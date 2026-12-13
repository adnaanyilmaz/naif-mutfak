/// <reference types="vite/client" />
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import { getDb } from '@/lib/cloudflare/db';
import { maintenanceDeps } from '@/services/maintenance-deps';
import { runDailyMaintenance } from '@/services/maintenance.service';
import { createSitemapRepo } from './sitemap';

const migrations = import.meta.glob<string>('../../migrations/*.sql', { query: '?raw', import: 'default', eager: true });
let proxy: Awaited<ReturnType<typeof getPlatformProxy<CloudflareEnv>>>;
let db: D1Database;
const now = new Date('2035-01-01T00:00:00Z');
const cutoff = now.getTime() / 1000 - 48 * 3600;
const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const post = (n: number) => `posts/${id}/${id.slice(0, -1)}${n}.jpg`;
const pdf = `ebooks/${id}/${id}/${id}.pdf`;
const photo = `site/author/${id}.png`;
const cover = `products/${id}/${id}.webp`;

beforeAll(async () => {
  proxy = await getPlatformProxy<CloudflareEnv>({ persist: false, remoteBindings: false });
  db = proxy.env.DB;
  for (const name of Object.keys(migrations).sort()) {
    const sql = migrations[name];
    if (!sql) throw new Error('Missing migration');
    await db.batch(sql.split('--> statement-breakpoint').map((s) => s.trim()).filter(Boolean).map((s) => db.prepare(s)));
  }
  await db.batch([
    db.prepare("INSERT INTO products (id, slug, cover_image_key) VALUES ('p','book',?)").bind(cover),
    db.prepare("INSERT INTO product_translations (product_id,locale,title,description_md) VALUES ('p','en','Book',?)")
      .bind(`![book](/media/${post(4)})`),
    db.prepare("INSERT INTO product_variants (id,product_id,content_locale,sku,price_try,price_usd,price_sar,pdf_r2_key) VALUES ('v','p','tr','sku',1,1,1,?)").bind(pdf),
    db.prepare("INSERT INTO posts (id,category,hero_image_key) VALUES ('draft','ekmekler',?)").bind(post(1)),
    db.prepare("INSERT INTO posts (id,category,status) VALUES ('public','ekmekler','published')"),
    db.prepare("INSERT INTO post_translations (post_id,locale,slug,title,is_published,body_md) VALUES ('draft','tr','draft','Draft',1,?)")
      .bind(`![draft](https://cdn.example.com/${post(2)})`),
    db.prepare("INSERT INTO post_translations (post_id,locale,slug,title,instructions_json) VALUES ('public','ar','hidden','Hidden',?)")
      .bind(JSON.stringify([{ steps: [{ id: '1', text: 'mix', imageKey: post(3) }] }])),
    db.prepare("INSERT INTO post_translations (post_id,locale,slug,title,is_published) VALUES ('public','en','bread','Bread',1)"),
    db.prepare("INSERT INTO site_settings (key,value_json) VALUES ('author',?)").bind(JSON.stringify({ photoKey: photo })),
    db.prepare("INSERT INTO admin_audit_log (actor_email,action,entity_type,entity_id,diff_json) VALUES ('a@example.org','upload','post','public',?)")
      .bind(JSON.stringify({ key: post(5) })),
  ]);
}, 60_000);

afterAll(async () => {
  await proxy?.dispose();
});

describe('daily maintenance on D1 and R2', () => {
  it('retains webhook-linked, provider-linked, paid and boundary-age orders, and purges expired admin records', async () => {
    const insert = db.prepare("INSERT INTO orders (id,provider,variant_id,customer_locale,status,provider_order_id,created_at) VALUES (?,'paddle','v','en',?,?,?)");
    await db.batch([
      insert.bind('stale', 'pending', null, cutoff - 1),
      insert.bind('boundary', 'pending', null, cutoff),
      insert.bind('paid', 'paid', null, cutoff - 1),
      insert.bind('provider', 'pending', 'pid', cutoff - 1),
      insert.bind('linked', 'pending', null, cutoff - 1),
      db.prepare("INSERT INTO webhook_events (provider,event_id,event_name,order_id,outcome) VALUES ('paddle','ev','ignored','linked','ignored')"),
      db.prepare("INSERT INTO admin_users (id,email) VALUES ('admin','a@example.org')"),
      db.prepare("INSERT INTO admin_sessions (user_id,token_hash,expires_at) VALUES ('admin','expired',1),('admin','live',?)").bind(cutoff + 200000),
      db.prepare("INSERT INTO admin_codes (id,user_id,purpose,code_hash,expires_at,created_at) VALUES ('c','admin','login','expired',1,0)"),
    ]);
    const result = await runDailyMaintenance(maintenanceDeps(proxy.env), now);
    expect(result).toMatchObject({ orders: 1, expired: 2, failures: 0 });
    expect(await db.prepare('SELECT id FROM orders ORDER BY id').raw()).toEqual([['boundary'], ['linked'], ['paid'], ['provider']]);
    expect(await db.prepare('SELECT token_hash FROM admin_sessions').raw()).toEqual([['live']]);
    expect(await db.prepare('SELECT count(*) FROM admin_codes').first('count(*)')).toBe(0);
  });

  it('preserves every stored reference across statuses and locales and deletes only old orphans', async () => {
    const { MEDIA_PUBLIC: media, EBOOKS_PRIVATE: books } = proxy.env;
    const keep = [photo, cover, post(1), post(2), post(3), post(4), post(5)];
    for (const key of [...keep, post(6)]) await media.put(key, 'test');
    const unused = pdf.replace('a', 'b');
    await books.put(pdf, 'test');
    await books.put(unused, 'test');
    expect(await runDailyMaintenance(maintenanceDeps(proxy.env), now)).toMatchObject({ media: 1, ebooks: 1, failures: 0 });
    expect((await media.list()).objects.map(({ key }) => key).sort()).toEqual(keep.sort());
    expect((await books.list()).objects.map(({ key }) => key)).toEqual([pdf]);
  });

  it('exposes only published translations and saleable editions to the sitemap', async () => {
    const repo = createSitemapRepo(getDb(proxy.env));
    expect(await repo.publishedPosts()).toEqual([{ id: 'public', category: 'ekmekler', locale: 'en', slug: 'bread' }]);
    expect(await repo.activeEditions()).toEqual([]);
    await db.prepare("UPDATE products SET status = 'active'").run();
    expect(await repo.activeEditions()).toEqual([]);
    await db.prepare('UPDATE product_variants SET is_active = 1').run();
    expect(await repo.activeEditions()).toEqual([{ slug: 'book', translation: 'en', edition: 'tr' }]);
  });

  it('aborts cleanup when a JSON column cannot be decoded', async () => {
    await db.prepare("UPDATE post_translations SET instructions_json = '{' WHERE locale = 'ar'").run();
    await proxy.env.MEDIA_PUBLIC.put(post(7), 'test');
    expect(await runDailyMaintenance(maintenanceDeps(proxy.env), now)).toMatchObject({ failures: 1, media: 0 });
    expect(await proxy.env.MEDIA_PUBLIC.head(post(7))).not.toBeNull();
  });
});
