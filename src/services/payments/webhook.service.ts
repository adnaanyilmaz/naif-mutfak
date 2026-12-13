import { DEFAULT_LOCALE } from '@/i18n/config';
import type { ApplyWebhookInput, OrderMutation, OrderRecord, OrdersRepo, WebhookOutcome } from '@/repositories/orders';
import type { ProductsRepo } from '@/repositories/products';
import { normalizeEmail } from '@/services/newsletter/subscribe.service';
import { WebhookPayloadError, type OrderEvent, type PaymentProvider } from './provider';

export interface WebhookDeps {
  orders: OrdersRepo;
  queueReceipt: (orderId: string) => void;
  products: ProductsRepo;
  now: () => Date;
  newId: () => string;
}

export interface WebhookResult {
  status: 200 | 400 | 401 | 500;
  body: { ok: boolean; duplicate?: boolean; outcome?: WebhookOutcome; error?: string };
  /** Safe-to-log identifiers only (no emails, no payloads). */
  log: { provider: string; eventId?: string; eventName?: string; orderId?: string | null; detail?: string };
}

type Plan = Omit<ApplyWebhookInput, 'event'> & { retryable?: boolean; orderId: string | null; outcome: WebhookOutcome; error: string | null };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function findOrder(
  deps: WebhookDeps,
  provider: PaymentProvider['id'],
  orderRef: string | null,
  providerOrderId: string,
): Promise<OrderRecord | null> {
  const known = await deps.orders.findByProviderOrderId(provider, providerOrderId);
  if (known) return known;
  // order_ref is client-influenced custom data: only trusted to locate a pending order of the same provider.
  if (orderRef && UUID.test(orderRef)) {
    const byRef = await deps.orders.findById(orderRef);
    if (byRef && byRef.provider === provider && (byRef.providerOrderId === null || byRef.providerOrderId === providerOrderId)) {
      return byRef;
    }
  }
  return null;
}

async function planPaid(deps: WebhookDeps, provider: PaymentProvider['id'], ev: Extract<OrderEvent, { kind: 'paid' }>): Promise<Plan> {
  const variantId = await deps.products.findVariantIdByProviderRef(provider, ev.providerVariantId);
  const existing = await findOrder(deps, provider, ev.orderRef, ev.providerOrderId);
  const orderId = existing?.id ?? deps.newId();
  const refunded = existing?.status === 'refunded';
  const previous = existing?.reviewReason;
  const replay = previous?.includes('unknown_variant') || previous?.includes('missing_email');
  if (existing?.status === 'paid' && !replay) {
    return { order: null, orderId, outcome: 'ignored', error: null };
  }

  const errors: string[] = [];
  if (!variantId) errors.push('unknown_variant');
  if (!ev.email) errors.push('missing_email');
  if (!ev.money.currency) errors.push('unsupported_currency');
  if (previous?.includes('variant_mismatch') || (variantId && existing?.variantId && existing.variantId !== variantId)) {
    errors.push('variant_mismatch');
  }
  const reviewReason = refunded ? null : errors.join(',') || null;
  const values = {
    providerOrderId: ev.providerOrderId,
    providerCustomerId: ev.providerCustomerId,
    providerVariantId: ev.providerVariantId,
    // Retain the expected edition while the provider mapping is missing.
    variantId: variantId ?? existing?.variantId ?? null,
    reviewReason,
    email: normalizeEmail(ev.email),
    currency: ev.money.currency,
    chargedCurrency: ev.money.chargedCurrency ?? ev.money.currency,
    amountSubtotal: ev.money.subtotal,
    amountTax: ev.money.tax,
    amountTotal: ev.money.total,
  };
  const order: OrderMutation = existing ? {
    kind: 'markPaid', orderId, refunded,
    ...(previous ? { previousReview: previous } : {}),
    values: { ...values, eventName: ev.eventName, occurredAt: ev.occurredAt },
  } : {
    kind: 'insert',
    values: {
      ...values, id: orderId, provider, customerLocale: DEFAULT_LOCALE, status: 'paid',
      lastEventName: ev.eventName, lastEventAt: ev.occurredAt, paidAt: ev.occurredAt,
    },
  };
  return {
    order, orderId, retryable: !refunded && (!variantId || !ev.email),
    outcome: refunded ? 'ignored' : reviewReason ? 'failed' : 'processed', error: reviewReason,
  };
}

async function planRefund(
  deps: WebhookDeps,
  provider: PaymentProvider['id'],
  ev: Extract<OrderEvent, { kind: 'refunded' }>,
): Promise<Plan> {
  const existing = await deps.orders.findByProviderOrderId(provider, ev.providerOrderId);
  if (existing) {
    const order: OrderMutation | null =
      existing.status === 'pending' || existing.status === 'paid'
        ? { kind: 'markRefunded', orderId: existing.id, eventName: ev.eventName, occurredAt: ev.occurredAt }
        : null;
    return { order, orderId: existing.id, outcome: order ? 'processed' : 'ignored', error: null };
  }
  // A refund can precede both the payment and its product mapping.
  const variantId = ev.providerVariantId
    ? await deps.products.findVariantIdByProviderRef(provider, ev.providerVariantId)
    : null;
  const orderId = deps.newId();
  return {
    order: {
      kind: 'insert',
      values: {
        id: orderId,
        provider,
        customerLocale: DEFAULT_LOCALE,
        variantId,
        status: 'refunded',
        providerOrderId: ev.providerOrderId,
        lastEventName: ev.eventName,
        lastEventAt: ev.occurredAt,
        refundedAt: ev.occurredAt,
      },
    },
    orderId,
    outcome: 'processed',
    error: null,
  };
}

/** verify (raw bytes) → parse (Zod) → plan → one atomic D1 batch keyed on (provider, event_id). */
export async function handleWebhook(args: {
  provider: PaymentProvider;
  raw: string;
  headers: Headers;
  deps: WebhookDeps;
}): Promise<WebhookResult> {
  const { provider, raw, headers, deps } = args;
  const log: WebhookResult['log'] = { provider: provider.id };

  if (!(await provider.verifyWebhook(raw, headers, deps.now()))) {
    return { status: 401, body: { ok: false, error: 'invalid_signature' }, log: { ...log, detail: 'invalid_signature' } };
  }

  try {
    const ev = await provider.parseEvent(raw);
    if (/^[a-z0-9_-]{1,128}$/i.test(ev.eventId)) log.eventId = ev.eventId;
    if (/^[a-z0-9_.-]{1,80}$/i.test(ev.eventName)) log.eventName = ev.eventName;

    for (let attempt = 0; ; attempt++) {
      let plan: Plan;
      if (ev.kind === 'ignored') {
        plan = { order: null, orderId: null, outcome: 'ignored', error: null };
      } else if (ev.kind === 'paid') {
        plan = await planPaid(deps, provider.id, ev);
      } else {
        plan = await planRefund(deps, provider.id, ev);
      }
      log.orderId = plan.orderId;

      const applied = await deps.orders.applyWebhook({
        event: {
          provider: provider.id,
          eventId: ev.eventId,
          eventName: ev.eventName,
          orderId: plan.orderId,
          outcome: plan.outcome,
          error: plan.error,
        },
        order: plan.order,
      });
      if (applied === 'conflict') {
        if (attempt === 0) continue;
        throw new Error('payment_conflict');
      }
      if (applied === 'duplicate') return { status: 200, body: { ok: true, duplicate: true }, log: { ...log, detail: 'duplicate' } };
      if (plan.retryable) {
        return { status: 500, body: { ok: false, error: 'retry_payment' }, log: { ...log, detail: 'retry_payment' } };
      }
      const outcome = applied === 'unchanged' ? 'ignored' : plan.outcome;
      if (ev.kind === 'paid' && outcome === 'processed' && plan.orderId) {
        try {
          deps.queueReceipt(plan.orderId);
        } catch {
          // The payment has committed. A scheduling failure must not cause a provider retry.
          log.detail = 'receipt_schedule_failed';
        }
      }
      return { status: 200, body: { ok: true, outcome }, log: { ...log, detail: log.detail ?? plan.error ?? outcome } };
    }
  } catch (err) {
    if (err instanceof WebhookPayloadError) {
      return { status: 400, body: { ok: false, error: 'invalid_payload' }, log: { ...log, detail: err.message } };
    }
    return { status: 500, body: { ok: false, error: 'internal' }, log: { ...log, detail: 'internal' } };
  }
}
