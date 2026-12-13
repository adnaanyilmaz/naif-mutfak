// In-memory repository fakes for service tests. Mirror the D1 semantics the services rely on
// (UNIQUE(provider, event_id) → whole batch rejected; monotonic WHERE guards on order updates).
import type { OrderRecord, OrdersRepo, WebhookEventRow } from '@/repositories/orders';
import type { ProductsRepo, VariantFile, VariantRecord } from '@/repositories/products';
import type { NewSubscriber, SubscriberRecord, SubscribersRepo } from '@/repositories/subscribers';

export type StoredOrder = OrderRecord & { [key: string]: unknown };

export function createFakeOrdersRepo(initial: StoredOrder[] = []) {
  const orders = new Map(initial.map((o) => [o.id, { ...o }]));
  const events: WebhookEventRow[] = [];

  const repo: OrdersRepo = {
    async createPending(v) {
      orders.set(v.id, { ...v, status: 'pending', providerOrderId: null, downloadCount: 0, maxDownloads: 10 });
    },
    async findById(id) {
      return orders.get(id) ?? null;
    },
    async findByProviderOrderId(provider, providerOrderId) {
      return [...orders.values()].find((o) => o.provider === provider && o.providerOrderId === providerOrderId) ?? null;
    },
    async applyWebhook({ event, order }) {
      const prior = events.findIndex(e => e.provider === event.provider && e.eventId === event.eventId);
      if (prior >= 0) {
        const old = events[prior];
        if (!order || !old?.error?.match(/unknown_variant|missing_email/) || old.orderId !== event.orderId) return 'duplicate';
        events.splice(prior, 1);
      }
      let changed = true;
      if (order?.kind === 'insert') {
        const { providerOrderId = null, ...rest } = order.values;
        orders.set(order.values.id, { ...rest, providerOrderId, downloadCount: 0, maxDownloads: 10 });
      } else if (order?.kind === 'markPaid') {
        const o = orders.get(order.orderId);
        if (o && (o.status === 'pending' || o.status === 'failed' || (order.previousReview && o.reviewReason === order.previousReview) || (order.refunded && !o.paidAt))) {
          const { eventName: _e, occurredAt, ...v } = order.values;
          orders.set(o.id, { ...o, ...v, status: order.refunded ? 'refunded' : 'paid', paidAt: occurredAt });
        } else changed = false;
      } else if (order?.kind === 'markRefunded') {
        const o = orders.get(order.orderId);
        if (o && (o.status === 'pending' || o.status === 'paid')) orders.set(o.id, { ...o, status: 'refunded', refundedAt: order.occurredAt });
      }
      events.push(event);
      return changed ? 'applied' : 'unchanged';
    },
    async consumeDownload(orderId, variantId) {
      const o = orders.get(orderId);
      if (!o || o.reviewReason || o.variantId !== variantId || o.status !== 'paid' || o.downloadCount >= o.maxDownloads) return null;
      o.downloadCount += 1;
      return o.variantId;
    },
  };
  return { repo, orders, events };
}

export const VARIANT_TR = '3f2a9d64-8c1b-4e7a-b5d2-0c6e1f4a7b11';
export const VARIANT_EN = '3f2a9d64-8c1b-4e7a-b5d2-0c6e1f4a7b12';

export const sampleVariants: VariantRecord[] = [
  {
    id: VARIANT_TR,
    productId: 'p1',
    contentLocale: 'tr',
    sku: 'EBOOK-TR',
    priceTry: 34900,
    priceUsd: 1200,
    priceSar: 4500,
    lsVariantId: '100001',
    paddlePriceId: 'pri_tr',
    isActive: true,
  },
  {
    id: VARIANT_EN,
    productId: 'p1',
    contentLocale: 'en',
    sku: 'EBOOK-EN',
    priceTry: 34900,
    priceUsd: 1200,
    priceSar: 4500,
    lsVariantId: '100002',
    paddlePriceId: 'pri_en',
    isActive: true,
  },
];

export function createFakeProductsRepo(files: Record<string, string | null> = {}): ProductsRepo {
  return {
    async listActive() {
      return [];
    },
    async findActiveBySlugs() {
      return [];
    },
    async findVariantForCheckout(id) {
      const v = sampleVariants.find((x) => x.id === id);
      return v ? { ...v, productStatus: 'active' } : null;
    },
    async findVariantIdByProviderRef(provider, ref) {
      return sampleVariants.find((v) => (provider === 'lemonsqueezy' ? v.lsVariantId : v.paddlePriceId) === ref)?.id ?? null;
    },
    async findVariantFile(variantId): Promise<VariantFile | null> {
      const v = sampleVariants.find((x) => x.id === variantId);
      if (!v) return null;
      return { variantId, pdfR2Key: variantId in files ? (files[variantId] ?? null) : `ebooks/p1/${variantId}.pdf`, productSlug: 'baking-at-home', contentLocale: v.contentLocale };
    },
  };
}

export function createFakeSubscribersRepo(initial: (SubscriberRecord & { email: string })[] = []) {
  const rows: (SubscriberRecord & { email: string } & Partial<NewSubscriber>)[] = [...initial];
  const resets: string[] = [];
  const repo: SubscribersRepo = {
    async findByEmail(email) {
      return rows.find((r) => r.email === email) ?? null;
    },
    async savePending(v, cutoff) {
      const row = rows.find((r) => r.email === v.email);
      if (row) {
        if (row.id !== v.id || (row.status !== 'pending' && row.status !== 'unsubscribed') ||
            (row.consentAt && row.consentAt > cutoff)) return false;
        Object.assign(row, v, { status: 'pending' });
        resets.push(v.id);
      } else rows.push({ ...v, status: 'pending' });
      return true;
    },
    async setUnsubscribeHash(id, hash) {
      const row = rows.find((r) => r.id === id);
      if (row) row.unsubscribeTokenHash = hash;
    },
    async canConfirm(hash, after) {
      return rows.some((r) => r.confirmTokenHash === hash && r.source !== 'checkout' && r.status === 'pending' && r.consentAt && r.consentAt > after);
    },
    async confirm(hash, after) {
      if (!(await repo.canConfirm(hash, after))) return false;
      const row = rows.find((r) => r.confirmTokenHash === hash);
      if (!row) return false;
      row.status = 'active';
      delete row.confirmTokenHash;
      return true;
    },
    async canUnsubscribe(hash) {
      return rows.some((r) => r.unsubscribeTokenHash === hash && r.status !== 'bounced');
    },
    async unsubscribe(hash) {
      const row = rows.find((r) => r.unsubscribeTokenHash === hash);
      if (!row || row.status === 'bounced') return false;
      row.status = 'unsubscribed';
      delete row.confirmTokenHash;
      return true;
    },
  };
  return { repo, rows, resets };
}

let counter = 0;
/** Deterministic UUID v4-shaped ids. */
export function fakeId(): string {
  counter += 1;
  return `00000000-0000-4000-8000-${String(counter).padStart(12, '0')}`;
}
