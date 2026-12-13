import { and, eq, inArray, isNull, or, lt, sql, type SQL } from 'drizzle-orm';
import { orders, webhookEvents } from '@/db/schema';
import type { Db } from '@/lib/cloudflare/db';
import type { Currency, Locale } from '@/validators/content';
import type { PaymentProviderId } from './products';
import { isGuardViolation, isUniqueViolation } from './db-errors';

export { isUniqueViolation } from './db-errors';

export type OrderStatus = 'pending' | 'paid' | 'refunded' | 'failed';
export type WebhookOutcome = 'processed' | 'ignored' | 'failed';

export interface OrderRecord {
  id: string;
  provider: PaymentProviderId;
  providerOrderId: string | null;
  variantId: string | null;
  reviewReason?: string | null;
  providerVariantId?: string | null;
  chargedCurrency?: string | null;
  customerLocale: Locale;
  status: OrderStatus;
  downloadCount: number;
  maxDownloads: number;
}

export interface PaidValues {
  providerOrderId: string;
  providerCustomerId: string;
  variantId: string | null;
  reviewReason?: string | null;
  providerVariantId?: string | null;
  chargedCurrency?: string | null;
  email: string;
  currency: Currency | null;
  amountSubtotal: number | null;
  amountTax: number | null;
  amountTotal: number | null;
  eventName: string;
  occurredAt: Date;
}

export interface NewOrder {
  id: string;
  provider: PaymentProviderId;
  customerLocale: Locale;
  variantId: string | null;
  reviewReason?: string | null;
  providerVariantId?: string | null;
  chargedCurrency?: string | null;
  status: OrderStatus;
  providerOrderId?: string;
  providerCustomerId?: string;
  email?: string;
  currency?: Currency | null;
  amountSubtotal?: number;
  amountTax?: number;
  amountTotal?: number;
  lastEventName?: string;
  lastEventAt?: Date;
  paidAt?: Date;
  refundedAt?: Date;
}

/** Order write applied atomically with the webhook event row. Guards keep the state machine monotonic. */
export type OrderMutation =
  | { kind: 'insert'; values: NewOrder }
  | { kind: 'markPaid'; previousReview?: string; refunded?: boolean; orderId: string; values: PaidValues }
  | { kind: 'markRefunded'; orderId: string; eventName: string; occurredAt: Date };

export interface WebhookEventRow {
  provider: PaymentProviderId;
  eventId: string;
  eventName: string;
  orderId: string | null;
  outcome: WebhookOutcome;
  error: string | null;
}

export interface ApplyWebhookInput {
  event: WebhookEventRow;
  order: OrderMutation | null;
}

export interface OrdersRepo {
  createPending(values: { id: string; provider: PaymentProviderId; variantId: string; customerLocale: Locale }): Promise<void>;
  findById(id: string): Promise<OrderRecord | null>;
  findByProviderOrderId(provider: PaymentProviderId, providerOrderId: string): Promise<OrderRecord | null>;
  /** One D1 batch (single transaction). Returns 'duplicate' when the event id was already recorded. */
  applyWebhook(input: ApplyWebhookInput): Promise<'applied' | 'duplicate' | 'unchanged' | 'conflict'>;
  /** Atomic entitlement check + counter. Returns the variant id, or null when not entitled. */
  consumeDownload(orderId: string, variantId: string): Promise<string | null>;
}

const recordColumns = {
  id: orders.id,
  provider: orders.provider,
  providerOrderId: orders.providerOrderId,
  variantId: orders.variantId,
  customerLocale: orders.customerLocale,
  status: orders.status,
  reviewReason: orders.reviewReason,
  providerVariantId: orders.providerVariantId,
  downloadCount: orders.downloadCount,
  maxDownloads: orders.maxDownloads,
};

export function createOrdersRepo(db: Db): OrdersRepo {
  function mutationQuery(m: OrderMutation) {
    switch (m.kind) {
      case 'insert':
        return db.insert(orders).values(m.values).returning({ id: orders.id });
      case 'markPaid':
        return db
          .update(orders)
          .set({
            status: m.refunded ? 'refunded' : 'paid',
            reviewReason: m.values.reviewReason ?? null,
            providerVariantId: m.values.providerVariantId,
            chargedCurrency: m.values.chargedCurrency,
            providerOrderId: m.values.providerOrderId,
            providerCustomerId: m.values.providerCustomerId,
            variantId: m.values.variantId,
            email: m.values.email,
            currency: m.values.currency,
            amountSubtotal: m.values.amountSubtotal,
            amountTax: m.values.amountTax,
            amountTotal: m.values.amountTotal,
            lastEventName: m.values.eventName,
            lastEventAt: m.values.occurredAt,
            paidAt: m.values.occurredAt,
          })
          .where(and(
            eq(orders.id, m.orderId),
            m.refunded ? and(eq(orders.status, 'refunded'), isNull(orders.paidAt))
              : m.previousReview ? and(eq(orders.status, 'paid'), eq(orders.reviewReason, m.previousReview))
              : inArray(orders.status, ['pending', 'failed']),
            or(isNull(orders.providerOrderId), eq(orders.providerOrderId, m.values.providerOrderId)),
          )).returning({ id: orders.id });
      case 'markRefunded':
        return db
          .update(orders)
          .set({ status: 'refunded', reviewReason: null, lastEventName: m.eventName, lastEventAt: m.occurredAt, refundedAt: m.occurredAt })
          .where(and(eq(orders.id, m.orderId), inArray(orders.status, ['pending', 'paid']))).returning({ id: orders.id });
    }
  }

  async function findOne(where: SQL | undefined): Promise<OrderRecord | null> {
    const rows = await db.select(recordColumns).from(orders).where(where).limit(1);
    return rows[0] ?? null;
  }

  return {
    async createPending(values) {
      await db.insert(orders).values({ ...values, status: 'pending' });
    },

    findById(id) {
      return findOne(eq(orders.id, id));
    },

    findByProviderOrderId(provider, providerOrderId) {
      return findOne(and(eq(orders.provider, provider), eq(orders.providerOrderId, providerOrderId)));
    },

    async applyWebhook({ event, order }) {
      // Order write first: webhook_events.order_id references orders.id.
      // If another payment claimed the pending reference, abort and re-plan.
      const orderId = order?.kind === 'markPaid' ? sql`CASE WHEN EXISTS (
        SELECT 1 FROM orders WHERE id = ${order.orderId} AND provider_order_id = ${order.values.providerOrderId}
      ) THEN ${order.orderId} ELSE json('conflict') END` : event.orderId;
      const eventInsert = db.insert(webhookEvents).values({ ...event, orderId });
      try {
        if (order) {
          // Only an unresolved event for this charge (or a pre-0011 unbound
          // failure) may be replaced. A final event always rolls back a replay.
          const [changed] = await db.batch([
            mutationQuery(order),
            db.delete(webhookEvents).where(and(
              eq(webhookEvents.provider, event.provider), eq(webhookEvents.eventId, event.eventId),
              eq(webhookEvents.outcome, 'failed'),
              or(isNull(webhookEvents.orderId), eq(webhookEvents.orderId, event.orderId ?? '')),
              sql`(instr(${webhookEvents.error}, 'unknown_variant') OR instr(${webhookEvents.error}, 'missing_email'))`,
            )),
            eventInsert,
          ]);
          if (changed.length === 0) return 'unchanged';
        } else {
          await eventInsert;
        }
        return 'applied';
      } catch (err) {
        if (isUniqueViolation(err, 'webhook_events')) return 'duplicate';
        if (isGuardViolation(err) || isUniqueViolation(err, 'orders.provider')) return 'conflict';
        throw err;
      }
    },

    async consumeDownload(orderId, variantId) {
      const rows = await db
        .update(orders)
        .set({ downloadCount: sql`${orders.downloadCount} + 1` })
        .where(and(eq(orders.id, orderId), eq(orders.variantId, variantId), isNull(orders.reviewReason), eq(orders.status, 'paid'), lt(orders.downloadCount, orders.maxDownloads)))
        .returning({ variantId: orders.variantId });
      return rows[0]?.variantId ?? null;
    },
  };
}
