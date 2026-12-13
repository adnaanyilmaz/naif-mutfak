// Integration: real D1 (Miniflare/workerd, in-memory) + generated migrations. Verifies the atomic
// webhook batch, UNIQUE(provider, event_id) idempotency, monotonic guards and the download counter.
import { createPaymentReviews } from './payment-reviews';
import { resolvePayment } from '@/services/admin/payment-reviews';
import { handleWebhook } from '@/services/payments/webhook.service';
import type { OrderEvent, PaymentProvider } from '@/services/payments/provider';
import { readFileSync } from 'node:fs';
import { drizzle } from 'drizzle-orm/d1';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import type { OutgoingEmail } from '@/lib/cloudflare/email';
import { completeTestCheckout } from '@/services/payments/test-checkout.service';
import { createLemonSqueezyProvider } from '@/services/payments/lemonsqueezy';
import { getLibrary, queueReceipt, requestLibraryLink } from '@/services/payments/library.service';
import { issueDownloadToken, mintOrderCookie } from '@/services/payments/delivery.service';
import { createOrderSummaryRepo } from './order-summary';
import { createProductsRepo } from './products';
import { sha256Hex } from '@/lib/cloudflare/crypto';
import { createOrderMailRepo } from './order-mail';
import { createSubscribersRepo } from './subscribers';
import { applyNewsletterLink, checkNewsletterLink } from '@/services/newsletter/links.service';
import { deriveUnsubscribeToken, subscribe } from '@/services/newsletter/subscribe.service';
import * as schema from '@/db/schema';
import { createOrdersRepo, type ApplyWebhookInput, type OrdersRepo } from './orders';

const PRODUCT = '11111111-1111-4111-8111-111111111111';
const VARIANT = '22222222-2222-4222-8222-222222222222';
const ORDER = '33333333-3333-4333-8333-333333333333';

let proxy: Awaited<ReturnType<typeof getPlatformProxy<{ DB: D1Database }>>>;
let repo: OrdersRepo;
let db: D1Database;

beforeAll(async () => {
  proxy = await getPlatformProxy<{ DB: D1Database }>({ persist: false, remoteBindings: false });
  db = proxy.env.DB;
  for (const file of ['0000_init.sql', '0010_transactional_email.sql']) {
    const sql = readFileSync(new URL(`../../migrations/${file}`, import.meta.url), 'utf8');
    const statements = sql.split('--> statement-breakpoint').map((s) => s.trim()).filter(Boolean);
    await db.batch(statements.map((s) => db.prepare(s)));
  }
  await db.batch([
    db.prepare("INSERT INTO products (id, slug, status) VALUES (?, 'p', 'active')").bind(PRODUCT),
    db
      .prepare(
        "INSERT INTO product_variants (id, product_id, content_locale, sku, price_try, price_usd, price_sar, ls_variant_id, is_active) VALUES (?, ?, 'en', 'SKU', 1, 1, 1, '100002', 1)",
      )
      .bind(VARIANT, PRODUCT),
  ]);
  repo = createOrdersRepo(drizzle(db, { schema }));
  await db.prepare("INSERT INTO orders(id, provider, variant_id, customer_locale, library_requested_at) VALUES (?, 'lemonsqueezy', ?, 'en', 123)").bind(ORDER, VARIANT).run();
  await db.prepare("INSERT INTO webhook_events(provider,event_id,event_name,order_id,outcome) VALUES ('lemonsqueezy','legacy','test',?,'ignored')").bind(ORDER).run();
  const migration = readFileSync(new URL('../../migrations/0011_payment_review.sql', import.meta.url), 'utf8');
  await db.batch(migration.split('--> statement-breakpoint').map((q) => db.prepare(q.trim())));
  expect((await repo.findById(ORDER))?.variantId).toBe(VARIANT);
  expect(await db.prepare('SELECT library_requested_at FROM orders').first('library_requested_at')).toBe(123);
  expect(await db.prepare('SELECT order_id FROM webhook_events').first('order_id')).toBe(ORDER);
  expect((await db.prepare('PRAGMA foreign_key_check').all()).results).toEqual([]);
}, 60_000);

afterAll(async () => {
  await proxy?.dispose();
});

const paidInput = (eventId: string): ApplyWebhookInput => ({
  event: { provider: 'lemonsqueezy', eventId, eventName: 'order_created', orderId: ORDER, outcome: 'processed', error: null },
  order: {
    kind: 'markPaid',
    orderId: ORDER,
    values: {
      providerOrderId: '9001',
      providerCustomerId: '77',
      variantId: VARIANT,
      email: 'buyer@example.com',
      currency: 'USD',
      amountSubtotal: 1200,
      amountTax: 216,
      amountTotal: 1416,
      eventName: 'order_created',
      occurredAt: new Date('2026-11-12T12:00:00Z'),
    },
  },
});

async function count(table: string): Promise<number> {
  const row = await db.prepare(`SELECT count(*) AS n FROM ${table}`).first<{ n: number }>();
  return row?.n ?? 0;
}

describe('OrdersRepo on D1', () => {
  it('applies event + order atomically without newsletter consent', async () => {
    expect(await repo.applyWebhook(paidInput('evt-1'))).toBe('applied');
    expect(await repo.findById(ORDER)).toMatchObject({ status: 'paid', providerOrderId: '9001' });
    expect(await count('webhook_events')).toBe(2);
    expect(await count('subscribers')).toBe(0);
  });

  it('returns duplicate for a replayed event id and rolls back the whole batch', async () => {
    const replay = paidInput('evt-1');
    if (replay.order?.kind === 'markPaid') replay.order.values.amountTotal = 999_999;
    expect(await repo.applyWebhook(replay)).toBe('duplicate');
    const row = await db.prepare('SELECT amount_total FROM orders WHERE id = ?').bind(ORDER).first<{ amount_total: number }>();
    expect(row?.amount_total).toBe(1416);
    expect(await count('webhook_events')).toBe(2);
  });

  it('reports a guarded no-op for a second event and grants one recovery claim per window', async () => {
    expect(await repo.applyWebhook(paidInput('evt-concurrent'))).toBe('unchanged');
    const recipients = createOrderMailRepo(drizzle(db, { schema }));
    const now = new Date();
    const claim = () => recipients.claimRecovery(ORDER, now, new Date(now.getTime() - 300_000));
    expect(await recipients.recipient(ORDER)).toEqual({ email: 'buyer@example.com', locale: 'en' });
    expect((await Promise.all([claim(), claim()])).filter(Boolean)).toHaveLength(1);
    expect(await recipients.claimRecovery(ORDER, new Date(now.getTime() + 300_000), now)).toBeTruthy();
  });

  it('counts downloads atomically up to max_downloads, then denies', async () => {
    await db.prepare('UPDATE orders SET max_downloads = 2 WHERE id = ?').bind(ORDER).run();
    const results = await Promise.all([1, 2, 3].map(() => repo.consumeDownload(ORDER, VARIANT)));
    expect(results.filter((r) => r === VARIANT)).toHaveLength(2);
    expect(results.filter((r) => r === null)).toHaveLength(1);
  });

  it('refund revokes entitlement and is never reverted by a later paid event', async () => {
    await repo.applyWebhook({
      event: { provider: 'lemonsqueezy', eventId: 'evt-2', eventName: 'order_refunded', orderId: ORDER, outcome: 'processed', error: null },
      order: { kind: 'markRefunded', orderId: ORDER, eventName: 'order_refunded', occurredAt: new Date() },
    });
    await db.prepare('UPDATE orders SET max_downloads = 10 WHERE id = ?').bind(ORDER).run();
    expect(await repo.consumeDownload(ORDER, VARIANT)).toBeNull();
    expect(await repo.applyWebhook(paidInput('evt-3'))).toBe('unchanged'); // guarded update: no-op
    expect((await repo.findById(ORDER))?.status).toBe('refunded');
    const recipients = createOrderMailRepo(drizzle(db, { schema }));
    expect(await recipients.claimRecovery(ORDER, new Date(), new Date())).toBeNull();
  });
});

it('runs a signed development purchase through D1, sends one receipt, and recovers only to the buyer', async () => {
  const store = drizzle(db, { schema });
  const id = crypto.randomUUID();
  const secret = 's'.repeat(40);
  const webhookSecret = 'w'.repeat(40);
  const tasks: Promise<unknown>[] = [];
  const mail: OutgoingEmail[] = [];
  let time = Date.now();
  const now = () => new Date(time);
  const summaries = createOrderSummaryRepo(store);
  const deps = {
    now, secret, summaries, recipients: createOrderMailRepo(store),
    siteUrl: 'http://localhost:3000', defer: (task: Promise<unknown>) => tasks.push(task),
    sendMail: async (message: OutgoingEmail) => { mail.push(message); return true; },
  };
  await repo.createPending({ id, provider: 'lemonsqueezy', variantId: VARIANT, customerLocale: 'en' });
  const provider = createLemonSqueezyProvider({ webhookSecret });
  const webhook = {
    orders: repo, products: createProductsRepo(store), now, newId: () => crypto.randomUUID(),
    queueReceipt: (ref: string) => queueReceipt(deps, ref),
  };
  const cookie = await mintOrderCookie(secret, id, now());
  const pay = () => completeTestCheckout({ now, summaries, secret, webhookSecret, webhook, provider }, cookie, { orderRef: id, locale: 'en' });
  await Promise.all([pay(), pay()]);
  await Promise.all(tasks);
  expect(mail).toHaveLength(1);
  expect(mail[0]?.to).toBe(`test+${id.slice(0, 8)}@naifmutfak.test`);
  expect(mail[0]?.text).toContain(id);
  const token = mail[0]?.text.split('/en/library/')[1] ?? '';
  expect((await getLibrary(deps, token, 'en')).state).toBe('ready');
  expect((await issueDownloadToken({ ...deps, orders: repo }, undefined, token)).status).toBe('ok');
  expect((await repo.findById(id))?.downloadCount).toBe(0);
  time += 72 * 3_600_000;
  expect(await getLibrary(deps, token, 'en')).toEqual({ state: 'expired' });
  requestLibraryLink(deps, token);
  requestLibraryLink(deps, token);
  await Promise.all(tasks);
  expect(mail).toHaveLength(2);
  expect(mail[1]?.to).toBe(mail[0]?.to);
  expect(mail[1]?.text).not.toEqual(mail[0]?.text);
  const fresh = mail[1]?.text.split('/en/library/')[1] ?? '';
  expect((await getLibrary(deps, fresh, 'en')).state).toBe('ready');
  await repo.applyWebhook({
    event: { provider: 'lemonsqueezy', eventId: 'evt-refund', eventName: 'order_refunded', orderId: id, outcome: 'processed', error: null },
    order: { kind: 'markRefunded', orderId: id, eventName: 'order_refunded', occurredAt: now() },
  });
  expect((await getLibrary(deps, fresh, 'en')).state).toBe('refunded');
  expect((await issueDownloadToken({ ...deps, orders: repo }, undefined, fresh)).status).toBe('not_paid');
});

describe('Newsletter on D1', () => {
  it('requires explicit signup even if a legacy checkout row has a confirmation hash', async () => {
    const token = 'a'.repeat(43);
    const now = new Date();
    const subscribers = createSubscribersRepo(drizzle(db, { schema }));
    await db.prepare("INSERT INTO subscribers (id,email,locale,source,status,confirm_token_hash,consent_at) VALUES (?,?,'tr','checkout','pending',?,?)")
      .bind('legacy', 'legacy@example.org', await sha256Hex(token), Math.floor(now.getTime() / 1000)).run();
    const deps = { subscribers, now: () => now };
    const link = { action: 'confirm', token };
    expect(await checkNewsletterLink(deps, link)).toBe(false);
    expect(await applyNewsletterLink(deps, link)).toBe(false);
    expect((await subscribers.findByEmail('legacy@example.org'))?.status).toBe('pending');
  });

  it('serializes resends, consumes one confirmation and preserves the first unsubscribe time', async () => {
    const subscribers = createSubscribersRepo(drizzle(db, { schema }));
    const secret = 's'.repeat(32);
    let time = Date.parse('2026-12-01T00:00:00Z');
    const tasks: Promise<unknown>[] = [];
    const deps = {
      subscribers, secret, now: () => new Date(time), newId: () => crypto.randomUUID(),
      limiter: { allow: async () => true }, siteUrl: 'https://example.org',
      sendMail: async () => true, defer: (task: Promise<unknown>) => tasks.push(task),
    };
    const input = { email: 'reader@example.org', locale: 'ar', source: 'footer', referrerPath: null, utm: null } as const;
    const signup = () => subscribe(deps, input, 'key');
    const first = await signup();
    expect(first.outcome).toBe('created');
    time += 300_000;
    const results = await Promise.all([signup(), signup()]);
    const token = results.find((v) => v.confirmToken)?.confirmToken;
    expect(tasks).toHaveLength(2);
    expect(await applyNewsletterLink(deps, { action: 'confirm', token: first.confirmToken })).toBe(false);
    const link = { action: 'confirm', token };
    expect(await checkNewsletterLink(deps, link)).toBe(true);
    const row = await subscribers.findByEmail(input.email);
    if (!row) throw new Error('missing row');
    expect(row.status).toBe('pending');
    const attempts = await Promise.all([applyNewsletterLink(deps, link), applyNewsletterLink(deps, link)]);
    expect(attempts.filter(Boolean)).toHaveLength(1);
    const read = () => db.prepare('SELECT status, confirmed_at, unsubscribed_at, confirm_token_hash FROM subscribers WHERE id = ?')
      .bind(row.id).first();
    expect(await read()).toMatchObject({ status: 'active', confirmed_at: time / 1000, confirm_token_hash: null });
    time += 300_000;
    expect((await signup()).outcome).toBe('unchanged');
    const cancel = { action: 'unsubscribe', token: await deriveUnsubscribeToken(secret, row.id) };
    expect(await checkNewsletterLink(deps, cancel)).toBe(true);
    expect((await subscribers.findByEmail(input.email))?.status).toBe('active');
    expect(await applyNewsletterLink(deps, cancel)).toBe(true);
    const unsubscribed = time / 1000;
    time += 1000;
    expect(await applyNewsletterLink(deps, cancel)).toBe(true);
    expect(await read()).toMatchObject({ status: 'unsubscribed', unsubscribed_at: unsubscribed });
    const again = await signup();
    expect(again.outcome).toBe('resubscribed');
    time += 7 * 86_400_000;
    expect(await applyNewsletterLink(deps, { action: 'confirm', token: again.confirmToken })).toBe(false);
    await Promise.all(tasks);
  });
});

it('prioritizes the refunded provider row over an existing pending reference under the real unique index', async () => {
  const ref = crypto.randomUUID();
  await repo.createPending({ id: ref, provider: 'lemonsqueezy', variantId: VARIANT, customerLocale: 'en' });
  const providerOrderId = 'refund-first';
  const common = { providerOrderId, occurredAt: new Date(), providerVariantId: '100002' };
  const receipts: string[] = [];
  const deps = {
    orders: repo, products: createProductsRepo(drizzle(db, { schema })), now: () => new Date(),
    newId: () => crypto.randomUUID(), queueReceipt: (id: string) => receipts.push(id),
  };
  const send = (event: OrderEvent) => {
    const provider: PaymentProvider = {
      ...createLemonSqueezyProvider({ webhookSecret: 'test' }),
      verifyWebhook: async () => true, parseEvent: async () => event,
    };
    return handleWebhook({ deps, provider, raw: '', headers: new Headers() });
  };
  await send({ ...common, kind: 'refunded', eventId: 'first', eventName: 'order_refunded' });
  const late = await send({
    ...common, kind: 'paid', eventId: 'late', eventName: 'order_created', orderRef: ref,
    providerCustomerId: '77', email: 'buyer@example.org',
    money: { currency: 'USD', subtotal: 10, tax: 1, total: 11 },
  });
  expect(late.status).toBe(200);
  expect(await repo.findByProviderOrderId('lemonsqueezy', providerOrderId)).toMatchObject({ status: 'refunded' });
  expect(await db.prepare('SELECT amount_total FROM orders WHERE provider_order_id=?').bind(providerOrderId).first('amount_total')).toBe(11);
  expect((await repo.findById(ref))?.providerOrderId).toBeNull();
  expect(receipts).toEqual([]);
});

it.each(['approve', 'refund'])('guards held orders and audits owner decision once (%s)', async action => {
  const id = crypto.randomUUID();
  const store = drizzle(db, { schema });
  const reviews = createPaymentReviews(store);
  await db.prepare("INSERT INTO orders(id,provider,variant_id,customer_locale,email,status,review_reason) VALUES (?, 'lemonsqueezy', ?, 'en', 'buyer@example.org', 'paid', 'variant_mismatch')").bind(id, VARIANT).run();
  expect(await repo.consumeDownload(id, VARIANT)).toBeNull();
  expect(await createOrderMailRepo(store).claimRecovery(id, new Date(), new Date())).toBeNull();
  expect((await createOrderSummaryRepo(store).find(id))?.status).toBe('pending');
  const form = new FormData();
  for (const [key, value] of Object.entries({ id, action, variant: VARIANT, reason: 'variant_mismatch' })) form.set(key, value);
  const sent: string[] = [];
  const deps = { reviews, products: createProductsRepo(store), now: () => new Date(), queueReceipt: (key: string) => sent.push(key) };
  const admin = { sub: 'owner', role: 'owner', email: 'owner@example.org' } as const;
  await expect(resolvePayment(deps, { ...admin, role: 'admin' }, form)).rejects.toThrow();
  const decide = () => resolvePayment(deps, admin, form);
  await Promise.all([decide(), decide()]);
  expect(await reviews.find(id)).toBeUndefined();
  expect(await db.prepare('SELECT count(*) AS n FROM admin_audit_log WHERE entity_id=?').bind(id).first('n')).toBe(1);
  expect(sent).toEqual(action === 'approve' ? [id] : []);
  expect(await repo.consumeDownload(id, VARIANT)).toBe(action === 'approve' ? VARIANT : null);
});

it('replaces only a retryable event when a missing provider mapping is repaired', async () => {
  const store = drizzle(db, { schema });
  const sent: string[] = [];
  const deps = {
    orders: repo, products: createProductsRepo(store), now: () => new Date(),
    newId: () => crypto.randomUUID(), queueReceipt: (id: string) => sent.push(id),
  };
  const provider: PaymentProvider = {
    ...createLemonSqueezyProvider({ webhookSecret: 'test' }),
    verifyWebhook: async () => true,
    parseEvent: async () => ({
      kind: 'paid', eventId: 'retry-unknown', eventName: 'order_created', orderRef: null,
      providerOrderId: 'unmapped', providerCustomerId: '1', providerVariantId: '999',
      email: 'buyer@example.org', money: { currency: 'USD', subtotal: 10, tax: 1, total: 11 },
      occurredAt: new Date('2026-12-10T00:00:00Z'),
    }),
  };
  const send = () => handleWebhook({ deps, provider, raw: '', headers: new Headers() });
  expect((await send()).status).toBe(500);
  expect((await send()).status).toBe(500);
  const held = await repo.findByProviderOrderId(provider.id, 'unmapped');
  expect(held).toMatchObject({ status: 'paid', variantId: null, reviewReason: 'unknown_variant' });
  expect(sent).toEqual([]);
  await db.prepare("UPDATE product_variants SET ls_variant_id='999' WHERE id=?").bind(VARIANT).run();
  expect((await send()).body.outcome).toBe('processed');
  expect((await send()).body.duplicate).toBe(true);
  expect(sent).toEqual([held?.id]);
  expect(await repo.findByProviderOrderId(provider.id, 'unmapped')).toMatchObject({ variantId: VARIANT, reviewReason: null });
});
