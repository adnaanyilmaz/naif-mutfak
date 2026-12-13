import { and, eq, isNotNull, isNull, sql } from 'drizzle-orm';
import { adminAuditLog, orders } from '@/db/schema';
import type { Db } from '@/lib/cloudflare/db';

const columns = {
  id: orders.id, reason: orders.reviewReason, provider: orders.provider,
  reference: orders.providerOrderId, edition: orders.providerVariantId,
  variantId: orders.variantId, currency: orders.chargedCurrency, amount: orders.amountTotal,
};
type Review = Pick<typeof orders.$inferSelect, 'id' | 'provider' | 'variantId'> & {
  reason: string | null;
  reference: string | null;
  edition: string | null;
  currency: string | null;
  amount: number | null;
};

export function createPaymentReviews(db: Db) {
  const held = and(eq(orders.status, 'paid'), isNotNull(orders.reviewReason));
  return {
    list: () => db.select(columns).from(orders).where(held).orderBy(orders.createdAt),
    async find(id: string) {
      const [row] = await db.select(columns).from(orders).where(and(held, eq(orders.id, id)));
      return row;
    },
    async resolve(row: Review, actorEmail: string, variantId: string | null, now: Date) {
      if (!row.reason) return false;
      const action = variantId ? 'payment.approve' : 'payment.refunded';
      const matches = and(held, eq(orders.id, row.id), eq(orders.reviewReason, row.reason),
        row.variantId ? eq(orders.variantId, row.variantId) : isNull(orders.variantId),
        row.edition ? eq(orders.providerVariantId, row.edition) : isNull(orders.providerVariantId));
      // Select the audit row under the same guard and transaction as the decision.
      const audit = db.insert(adminAuditLog).select(db.select({
        id: sql<number>`null`.as('id'),
        actorEmail: sql<string>`${actorEmail}`.as('actor_email'),
        action: sql<string>`${action}`.as('action'),
        entityType: sql<string>`'order'`.as('entity_type'),
        entityId: orders.id,
        diffJson: sql<Record<string, unknown>>`json_object('reason', ${orders.reviewReason}, 'variantId', ${variantId})`.as('diff_json'),
        createdAt: sql<Date>`unixepoch()`.as('created_at'),
      }).from(orders).where(matches));
      const [, changed] = await db.batch([audit, db.update(orders).set(variantId
        ? { reviewReason: null, variantId }
        : { reviewReason: null, status: 'refunded', refundedAt: now }
      ).where(matches).returning({ id: orders.id })]);
      return changed.length === 1;
    },
  };
}
