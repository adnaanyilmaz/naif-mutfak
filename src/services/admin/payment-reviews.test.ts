import { readFileSync } from 'node:fs';
import { drizzle } from 'drizzle-orm/d1';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import * as schema from '@/db/schema';
import { createOrdersRepo } from '@/repositories/orders';
import { createPaymentReviews } from '@/repositories/payment-reviews';
import { createProductsRepo } from '@/repositories/products';
import { AdminForbiddenError, type AdminIdentity } from './auth.service';
import { resolvePayment } from './payment-reviews';

const owner: AdminIdentity = { sub: 'owner', role: 'owner', email: 'owner@example.org' };
const variant = crypto.randomUUID();
let proxy: Awaited<ReturnType<typeof getPlatformProxy<{ DB: D1Database }>>>;

beforeAll(async () => {
  proxy = await getPlatformProxy<{ DB: D1Database }>({ persist: false, remoteBindings: false });
  const db = proxy.env.DB;
  for (const file of ['0000_init.sql', '0010_transactional_email.sql', '0011_payment_review.sql']) {
    const sql = readFileSync(new URL(`../../../migrations/${file}`, import.meta.url), 'utf8');
    const statements = sql.split('--> statement-breakpoint').map(q => q.trim()).filter(Boolean);
    await db.batch(statements.map(q => db.prepare(q)));
  }
  const product = crypto.randomUUID();
  await db.batch([
    db.prepare("INSERT INTO products (id, slug, status) VALUES (?, 'p', 'active')").bind(product),
    db.prepare(`INSERT INTO product_variants (id, product_id, content_locale, sku, price_try, price_usd, price_sar, is_active)
      VALUES (?, ?, 'en', 'SKU', 1, 1, 1, 1)`).bind(variant, product),
  ]);
}, 60_000);

afterAll(async () => { await proxy?.dispose(); });

async function setup() {
  const id = crypto.randomUUID();
  const db = proxy.env.DB;
  await db.prepare(`INSERT INTO orders (id, provider, variant_id, customer_locale, email, status, review_reason)
    VALUES (?, 'lemonsqueezy', ?, 'en', 'buyer@example.org', 'paid', 'variant_mismatch')`).bind(id, variant).run();
  const store = drizzle(db, { schema });
  const deps = {
    reviews: createPaymentReviews(store), products: createProductsRepo(store),
    now: () => new Date(), queueReceipt: vi.fn(),
  };
  const form = new FormData();
  form.set('id', id);
  form.set('reason', 'variant_mismatch');
  form.set('variant', variant);
  form.set('action', 'approve');
  const decide = (admin = owner) => resolvePayment(deps, admin, form);
  return { id, form, decide, orders: createOrdersRepo(store), ...deps };
}

it('rejects a non-owner', async () => {
  const { decide, reviews, id } = await setup();
  await expect(decide({ ...owner, role: 'admin' })).rejects.toThrow(AdminForbiddenError);
  expect(await reviews.find(id)).toBeDefined();
});

it.each([
  ['reason', 'unsupported_currency'],
  ['variant', crypto.randomUUID()],
])('rejects an approval with an outdated %s', async (field, value) => {
  const { decide, reviews, form, id, queueReceipt } = await setup();
  form.set(field, value);
  expect(await decide()).toBe(false);
  expect(await reviews.find(id)).toBeDefined();
  expect(queueReceipt).not.toHaveBeenCalled();
});

it('accepts one concurrent approval and queues one receipt', async () => {
  const { decide, id, queueReceipt } = await setup();
  expect((await Promise.all([decide(), decide()])).sort()).toEqual([false, true]);
  expect(await decide()).toBe(false);
  expect(queueReceipt).toHaveBeenCalledExactlyOnceWith(id);
});

it('leaves no deliverable order after a refund', async () => {
  const { decide, id, orders, form, queueReceipt } = await setup();
  form.set('action', 'refund');
  expect(await decide()).toBe(true);
  expect(await orders.findById(id)).toMatchObject({ status: 'refunded' });
  expect(await orders.consumeDownload(id, variant)).toBeNull();
  expect(queueReceipt).not.toHaveBeenCalled();
});
