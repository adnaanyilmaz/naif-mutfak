// Integration: real D1 (Miniflare/workerd, in-memory). Verifies the optimistic-concurrency guard rolls back
// the whole batch, slug uniqueness mapping, upload swaps keeping the token, audit rows, and analytics SQL.
import { readFileSync } from 'node:fs';
import { drizzle } from 'drizzle-orm/d1';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import { getUploadStores } from '@/lib/cloudflare/r2';
import { sha256Hex } from '@/lib/cloudflare/crypto';
import * as schema from '@/db/schema';
import { createAdminAccountsRepo } from './admin-accounts';
import { createUploadIntents } from './upload-intents';
import { createAdminPostsRepo, type AdminPostsRepo, type SavePostWrite } from './admin-posts';
import { createAdminProductsRepo } from './admin-products';
import { createAnalyticsRepo } from './analytics.repo';

const POST_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const POST_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const PRODUCT = '11111111-1111-4111-8111-111111111111';
const VARIANT = '22222222-2222-4222-8222-222222222222';
const T0 = new Date('2026-11-01T00:00:00Z');
const audit = { actorEmail: 'chef@naifmutfak.com', action: 'post.save', entityType: 'post' as const, entityId: POST_A, diff: null };

let proxy: Awaited<ReturnType<typeof getPlatformProxy<Pick<CloudflareEnv, 'DB' | 'MEDIA_PUBLIC' | 'EBOOKS_PRIVATE'>>>>;
let db: D1Database;
let repo: AdminPostsRepo;

beforeAll(async () => {
  proxy = await getPlatformProxy<Pick<CloudflareEnv, 'DB' | 'MEDIA_PUBLIC' | 'EBOOKS_PRIVATE'>>({ persist: false, remoteBindings: false });
  db = proxy.env.DB;
  for (const file of ['0000_init.sql', '0002_ai_translation_meta.sql', '0003_recipe_video.sql', '0005_recipe_extras.sql', '0006_recipe_diet.sql', '0007_comments.sql', '0008_admin_accounts.sql', '0009_sweet_luke_cage.sql', '0012_upload_intents.sql']) {
    const sql = readFileSync(new URL(`../../migrations/${file}`, import.meta.url), 'utf8');
    await db.batch(sql.split('--> statement-breakpoint').map((s) => s.trim()).filter(Boolean).map((s) => db.prepare(s)));
  }
  const t0 = T0.getTime() / 1000;
  await db.batch([
    db.prepare("INSERT INTO posts (id, category, status, updated_at) VALUES (?, 'ekmekler', 'draft', ?), (?, 'ekmekler', 'draft', ?)").bind(POST_A, t0, POST_B, t0),
    db.prepare("INSERT INTO post_translations (post_id, locale, slug, title) VALUES (?, 'en', 'taken-slug', 'B')").bind(POST_B),
    db.prepare("INSERT INTO products (id, slug, status) VALUES (?, 'p', 'active')").bind(PRODUCT),
    db
      .prepare("INSERT INTO product_variants (id, product_id, content_locale, sku, price_try, price_usd, price_sar, is_active) VALUES (?, ?, 'en', 'SKU-EN', 1, 1, 1, 1)")
      .bind(VARIANT, PRODUCT),
  ]);
  repo = createAdminPostsRepo(drizzle(db, { schema }));
}, 60_000);

afterAll(async () => {
  await proxy?.dispose();
});

const write = (expected: Date, next: Date, slug: string, title: string): SavePostWrite => ({
  postId: POST_A,
  expectedUpdatedAt: expected,
  nextUpdatedAt: next,
  publishAt: next,
  post: {
    status: 'published',
    category: 'ekmekler',
    isRecipe: false,
    prepMinutes: null,
    cookMinutes: null,
    restMinutes: null,
    baseServings: null,
    difficulty: null,
    featuredProductId: null,
    youtubeVideoId: null,
    relatedPostIds: [],
    dietTags: [],
    allergens: [],
    nutrition: null,
  },
  translations: [
    {
      locale: 'en',
      slug,
      title,
      dek: 'd',
      bodyMd: 'b',
      heroImageAlt: null,
      seoTitle: null,
      seoDescription: null,
      ingredients: null,
      instructions: null,
      keywords: ['k'],
      cuisine: null,
      yieldUnit: null, equipment: [], tips: [], storageNote: null, servingNote: null,
      isPublished: true,
    },
  ],
  audit,
});

const count = async (table: string) => (await db.prepare(`SELECT count(*) AS n FROM ${table}`).first<{ n: number }>())?.n ?? 0;

describe('AdminPostsRepo on D1', () => {
  const T1 = new Date(T0.getTime() + 1000);

  it('saves when the token matches (post + translation + audit in one batch)', async () => {
    expect(await repo.save(write(T0, T1, 'first', 'First'))).toBe('saved');
    const post = await repo.find(POST_A);
    expect(post).toMatchObject({ status: 'published', updatedAt: T1, publishedAt: T1 });
    expect(post?.translations[0]).toMatchObject({ slug: 'first', keywords: ['k'], isPublished: true });
    expect(await count('admin_audit_log')).toBe(1);
  });

  it('returns conflict for a stale token and changes nothing', async () => {
    expect(await repo.save(write(T0, new Date(T0.getTime() + 5000), 'stale', 'Stale'))).toBe('conflict');
    const post = await repo.find(POST_A);
    expect(post?.translations[0]?.slug).toBe('first');
    expect(post?.updatedAt).toEqual(T1);
    expect(await count('admin_audit_log')).toBe(1);
  });

  it('maps (locale, slug) collisions to slug_taken and rolls back', async () => {
    expect(await repo.save(write(T1, new Date(T1.getTime() + 1000), 'taken-slug', 'Dup'))).toBe('slug_taken');
    expect((await repo.find(POST_A))?.updatedAt).toEqual(T1);
    expect(await repo.isSlugTaken('en', 'taken-slug', POST_A)).toBe(true);
    expect(await repo.isSlugTaken('en', 'first', POST_A)).toBe(false);
  });

  it('keeps published_at from the first publish', async () => {
    const T2 = new Date(T1.getTime() + 60_000);
    expect(await repo.save(write(T1, T2, 'first', 'Again'))).toBe('saved');
    expect((await repo.find(POST_A))?.publishedAt).toEqual(T1);
  });

  it('hero image swaps keep updated_at (the editor token) and return the previous key', async () => {
    const before = (await repo.find(POST_A))?.updatedAt;
    expect(await repo.setHeroImage(POST_A, 'posts/a/1.png', { ...audit, action: 'upload.post_hero' })).toEqual({ previousKey: null });
    expect(await repo.setHeroImage(POST_A, 'posts/a/2.png', { ...audit, action: 'upload.post_hero' })).toEqual({ previousKey: 'posts/a/1.png' });
    expect((await repo.find(POST_A))?.updatedAt).toEqual(before);
  });

  it('saves an AI translation as an unpublished draft with metadata, advancing updated_at', async () => {
    const current = (await repo.find(POST_A))!.updatedAt;
    const T2 = new Date(current.getTime() + 1000);
    const report = { checks: [{ code: 'numbers' as const, field: 'bodyMd' }], review: [], reviewed: true };
    const meta = { sourceHash: 'h1', contentHash: 'c1', report, translatedAt: new Date('2026-11-02T00:00:00Z') };
    const translation = { ...write(T0, T0, 'ai-bread', 'AI Bread').translations[0]!, locale: 'ar' as const, isPublished: false };
    expect(await repo.saveAiTranslation({ expectedUpdatedAt: current, nextUpdatedAt: T2, postId: POST_A, translation, meta, audit: { ...audit, action: 'post.translate' } })).toBe('saved');
    const post = await repo.find(POST_A);
    expect(post?.translations.find((t) => t.locale === 'ar')).toMatchObject({ slug: 'ai-bread', isPublished: false });
    expect(post?.aiMeta.ar).toEqual(meta);
    expect(post?.aiMeta.en).toBeUndefined();
    expect(post?.updatedAt).toEqual(T2);
    expect(await repo.save(write(current, T2, 'stale', 'Stale'))).toBe('conflict');
    expect(await repo.saveAiTranslation({ postId: POST_A, expectedUpdatedAt: T1, nextUpdatedAt: T2, translation, meta, audit })).toBe('conflict');
  });

  it('maps AI translation slug collisions to slug_taken', async () => {
    const report = { checks: [], review: [], reviewed: false };
    const meta = { sourceHash: 'h', contentHash: 'c', report, translatedAt: T0 };
    const translation = { ...write(T0, T0, 'taken-slug', 'Dup').translations[0]!, isPublished: false };
    expect(await repo.saveAiTranslation({ postId: POST_A, expectedUpdatedAt: (await repo.find(POST_A))!.updatedAt, nextUpdatedAt: new Date(), translation, meta, audit })).toBe('slug_taken');
  });
});

describe('AnalyticsRepo on D1', () => {
  it('aggregates paid revenue per currency and period, never across currencies', async () => {
    const day = (d: string) => new Date(`${d}T12:00:00Z`).getTime() / 1000;
    const ins = db.prepare(
      'INSERT INTO orders (id, provider, variant_id, customer_locale, currency, amount_total, status, paid_at, refunded_at, created_at, email) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    );
    await db.batch([
      ins.bind('o1', 'lemonsqueezy', VARIANT, 'en', 'USD', 1200, 'paid', day('2026-11-10'), null, day('2026-11-10'), 'a@example.com'),
      ins.bind('o2', 'lemonsqueezy', VARIANT, 'tr', 'TRY', 34900, 'paid', day('2026-11-10'), null, day('2026-11-10'), 'b@example.com'),
      ins.bind('o3', 'paddle', VARIANT, 'en', 'USD', 1200, 'paid', day('2026-11-11'), null, day('2026-11-11'), 'c@example.com'),
      ins.bind('o4', 'paddle', VARIANT, 'en', 'USD', 1200, 'refunded', day('2026-11-09'), day('2026-11-11'), day('2026-11-09'), null),
      ins.bind('o5', 'paddle', VARIANT, 'ar', null, null, 'pending', null, null, day('2026-11-11'), null),
    ]);
    const analytics = createAnalyticsRepo(drizzle(db, { schema }));
    const range = { from: new Date('2026-11-01T00:00:00Z'), to: new Date('2026-11-13T00:00:00Z') };

    expect(await analytics.grossByCurrency(range)).toEqual(
      expect.arrayContaining([
        { currency: 'USD', orders: 2, gross: 2400 },
        { currency: 'TRY', orders: 1, gross: 34900 },
      ]),
    );
    expect(await analytics.refundsByCurrency(range)).toEqual([{ currency: 'USD', refunds: 1, amount: 1200 }]);
    expect(await analytics.revenueSeries(range, 'day')).toEqual([
      { period: '2026-11-10', currency: 'TRY', gross: 34900, orders: 1 },
      { period: '2026-11-10', currency: 'USD', gross: 1200, orders: 1 },
      { period: '2026-11-11', currency: 'USD', gross: 1200, orders: 1 },
    ]);
    expect(await analytics.byEdition(range)).toEqual(expect.arrayContaining([expect.objectContaining({ slug: 'p', contentLocale: 'en', currency: 'USD', orders: 2 })]));
    expect(await analytics.conversionCounts(range, new Date('2026-11-12T00:00:00Z'))).toEqual({ paid: 4, stalePending: 1, failed: 0 });

    const filters = { range, status: null, provider: null, currency: null, productId: null };
    const page1 = await analytics.ordersPage(filters, null, 2);
    const last = page1[1];
    if (!last) throw new Error('expected 2 rows');
    const page2 = await analytics.ordersPage(filters, { createdAt: last.createdAt.getTime() / 1000, id: last.id }, 10);
    expect([...page1, ...page2].map((o) => o.id)).toEqual(['o5', 'o3', 'o2', 'o1', 'o4']);
  });
});

describe('deleting on D1', () => {
  const del = (entityType: 'post' | 'product', entityId: string) => ({ ...audit, action: `${entityType}.delete`, entityType, entityId });
  const one = async (sql: string, ...args: string[]) => (await db.prepare(sql).bind(...args).first<{ n: number }>())?.n ?? 0;

  it('removes a post with its translations and writes an audit row', async () => {
    const before = await count('admin_audit_log');
    await repo.remove(POST_B, del('post', POST_B));
    expect(await repo.find(POST_B)).toBeNull();
    expect(await one('SELECT count(*) AS n FROM post_translations WHERE post_id = ?', POST_B)).toBe(0);
    expect(await count('admin_audit_log')).toBe(before + 1);
  });

  it('removes an e-book without orders, cascading editions and clearing featured links', async () => {
    const products = createAdminProductsRepo(drizzle(db, { schema }));
    const FREE = '33333333-3333-4333-8333-333333333333';
    await db.batch([
      db.prepare("INSERT INTO products (id, slug, status) VALUES (?, 'free', 'draft')").bind(FREE),
      db.prepare("INSERT INTO product_translations (product_id, locale, title) VALUES (?, 'tr', 'T')").bind(FREE),
      db.prepare("INSERT INTO product_variants (id, product_id, content_locale, sku, price_try, price_usd, price_sar) VALUES ('v-free', ?, 'tr', 'SKU-FREE', 1, 1, 1)").bind(FREE),
      db.prepare('UPDATE posts SET featured_product_id = ? WHERE id = ?').bind(FREE, POST_A),
    ]);
    expect(await products.countOrders(FREE)).toBe(0);
    expect(await products.remove(FREE, del('product', FREE))).toBe('removed');
    expect(await products.find(FREE)).toBeNull();
    expect(await one('SELECT count(*) AS n FROM product_variants WHERE product_id = ?', FREE)).toBe(0);
    expect((await repo.find(POST_A))?.featuredProductId).toBeNull();
  });

  it('refuses to remove an e-book that has orders and leaves it intact', async () => {
    const products = createAdminProductsRepo(drizzle(db, { schema }));
    await db.prepare("INSERT OR IGNORE INTO orders (id, provider, variant_id, customer_locale, status) VALUES ('ord-del', 'lemonsqueezy', ?, 'en', 'pending')").bind(VARIANT).run();
    const before = await count('admin_audit_log');
    expect(await products.countOrders(PRODUCT)).toBeGreaterThan(0);
    expect(await products.remove(PRODUCT, del('product', PRODUCT))).toBe('has_orders');
    expect(await products.find(PRODUCT)).not.toBeNull();
    expect(await count('admin_audit_log')).toBe(before);
  });
});

describe('atomic admin claims on local SQLite', () => {
  const userId = 'owner';
  const expiresAt = new Date(T0.getTime() + 600_000);
  const entry = { ...audit, entityType: 'admin_user' as const, entityId: userId };

  beforeAll(async () => {
    await createAdminAccountsRepo(drizzle(db, { schema })).insert({ id: userId, role: 'owner', email: audit.actorEmail }, entry);
  });

  it('streams a pinned R2 version, detects replacement and hashes only the private final copy', async () => {
    const store = getUploadStores(proxy.env).ebooks;
    const key = 'staging/example.pdf';
    const pdf = '%PDF-1.7\n' + 'a'.repeat(8 * 1024 * 1024);
    const put = (data: string) => store.put(key, new Blob([data]).stream(), 'application/pdf', data.length);
    await put(pdf);
    const first = await store.inspect(key);
    if (!first) throw Error('missing staging object');
    expect(first.size).toBe(pdf.length);
    expect(first.prefix.length).toBe(16);
    const snapshot = await store.openVersion(key, first.version);
    if (!snapshot) throw Error('missing snapshot');
    await store.put('final.pdf', snapshot, 'application/pdf', first.size);
    await put('%PDF-replacement');
    expect(await store.openVersion(key, first.version)).toBeNull();
    expect(await store.sha256('final.pdf')).toBe(await sha256Hex(pdf));
  });

  it('counts simultaneous failures, preserves the lock and rejects exhausted codes', async () => {
    const accounts = createAdminAccountsRepo(drizzle(db, { schema }));
    await Promise.all(Array.from({ length: 9 }, () => accounts.recordFailure(userId, T0, expiresAt, 10)));
    expect((await accounts.findById(userId))?.failedAttempts).toBe(9);
    await Promise.all(Array.from({ length: 4 }, () => accounts.recordFailure(userId, T0, expiresAt, 10)));
    expect(await accounts.findById(userId)).toMatchObject({ failedAttempts: 0, lockedUntil: expiresAt });
    const code = { id: 'a', userId, purpose: 'login' as const, codeHash: 'hash', attempts: 0, expiresAt, createdAt: T0 };
    await accounts.putCode(code);
    await Promise.all(Array.from({ length: 8 }, () => accounts.bumpCodeAttempts(code.id, 5)));
    expect((await accounts.latestCode(userId, 'login'))?.attempts).toBe(5);
    expect(await accounts.startSession({ tokenHash: 'bad', userId, expiresAt }, T0, entry, { code, now: T0, limit: 5 })).toBe(false);
  });

  it('admits a single session and a single reset from concurrent claims', async () => {
    const accounts = createAdminAccountsRepo(drizzle(db, { schema }));
    const code = { id: 'b', userId, purpose: 'login' as const, codeHash: 'hash', attempts: 0, expiresAt, createdAt: T0 };
    await accounts.putCode(code);
    const before = await count('admin_audit_log');
    const sessions = await Promise.all(['a', 'b'].map(tokenHash =>
      accounts.startSession({ tokenHash, userId, expiresAt }, T0, entry, { code, now: T0, limit: 5 })));
    expect(sessions.filter(Boolean)).toHaveLength(1);
    expect(await count('admin_sessions')).toBe(1);
    const reset = { ...code, id: 'c', purpose: 'reset' as const };
    await accounts.putCode(reset);
    const results = await Promise.all(['first', 'second'].map(hash =>
      accounts.setPassword(userId, hash, entry, { code: reset, now: T0, limit: 1 })));
    expect(results.filter(Boolean)).toHaveLength(1);
    expect((await accounts.findById(userId))?.passwordHash).toBe(results[0] ? 'first' : 'second');
    expect(await count('admin_sessions')).toBe(0);
    expect(await count('admin_audit_log')).toBe(before + 2);
  });

  it('claims a Worker PUT and finalize once each for the issuing admin', async () => {
    const intents = createUploadIntents(drizzle(db, { schema }));
    const target = { key: 'staging/test', actorId: userId, kind: 'post_hero', entityId: POST_A };
    await intents.issue({ ...target, size: 10, contentType: 'image/png', workerPut: true, expiresAt }, T0);
    const put = (actor: string) => intents.claimPut(target.key, actor, 'image/png', 10, T0);
    expect(await put('other')).toBe(false);
    expect((await Promise.all([put(userId), put(userId)])).filter(Boolean)).toHaveLength(1);
    expect(await intents.consume({ ...target, kind: 'step_image' }, T0)).toBeNull();
    expect((await Promise.all([intents.consume(target, T0), intents.consume(target, T0)])).filter(Boolean)).toHaveLength(1);
  });
});
