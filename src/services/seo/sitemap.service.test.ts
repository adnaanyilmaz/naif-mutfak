import { describe, expect, it, vi } from 'vitest';
import { buildRobots, buildSitemap, type SitemapDeps } from './sitemap.service';

const siteUrl = 'https://example.com/';
function setup(open: boolean): SitemapDeps {
  return {
    siteUrl,
    ebooksEnabled: async () => open,
    repo: {
      publishedPosts: async () => [
        { id: '1', slug: 'ekmek', category: 'ekmekler', locale: 'tr' },
        { id: '1', slug: 'bread', category: 'ekmekler', locale: 'en' },
        { id: '2', slug: 'sourdough', category: 'ekmekler', locale: 'en' },
        { id: '3', slug: 'cake', category: 'unknown', locale: 'ar' },
      ],
      activeEditions: async () => [
        { slug: 'both', translation: 'tr', edition: 'tr' },
        { slug: 'both', translation: 'en', edition: 'tr' },
        { slug: 'arabic', translation: 'tr', edition: 'ar' },
        { slug: 'english', translation: 'en', edition: 'tr' },
      ],
    },
  };
}

describe('sitemap', () => {
  it('groups posts by id, uses localized slugs and emits each populated category once per locale', async () => {
    const deps = setup(false);
    const editions = vi.spyOn(deps.repo, 'activeEditions');
    const entries = await buildSitemap(deps);
    const urls = entries.map((entry) => entry.url);
    expect(editions).not.toHaveBeenCalled();
    expect(urls).toHaveLength(12 + 4 + 2);
    expect(urls).toContain(siteUrl + 'ar/privacy');
    expect(urls.some((url) => /\/(terms|refund)$/.test(url))).toBe(false);
    expect(urls).toContain(siteUrl + 'ar/about');
    expect(urls.filter((url) => url.includes('/kategori/'))).toEqual([
      siteUrl + 'tr/blog/kategori/ekmekler', siteUrl + 'en/blog/kategori/ekmekler',
    ]);
    expect(urls.some((url) => url.includes('/ebooks'))).toBe(false);
    const languages = { tr: siteUrl + 'tr/blog/ekmek', en: siteUrl + 'en/blog/bread' };
    for (const url of Object.values(languages)) {
      expect(entries.find((entry) => entry.url === url)?.alternates.languages).toEqual(languages);
    }
  });

  it('includes the open store and only detail URLs with both translated copy and an edition, including fallback', async () => {
    const entries = await buildSitemap(setup(true));
    expect(entries.filter(({ url }) => /\/(terms|refund)$/.test(url))).toHaveLength(6);
    const books = entries.filter(({ url }) => url.includes('/ebooks'));
    expect(books).toHaveLength(3 + 3 + 1 + 1);
    expect(books.find(({ url }) => url.endsWith('/arabic'))?.alternates.languages).toEqual({ ar: siteUrl + 'ar/ebooks/arabic' });
    expect(books.find(({ url }) => url.endsWith('/english'))?.alternates.languages).toEqual({ en: siteUrl + 'en/ebooks/english' });
  });
});

describe('robots', () => {
  it.each(['development', 'preview'] as const)('blocks all crawlers in %s', (ENVIRONMENT) => {
    expect(buildRobots({ ENVIRONMENT, SITE_URL: siteUrl })).toEqual({ rules: { userAgent: '*', disallow: '/' } });
  });

  it('lists the production sitemap and excludes private and reader-specific URLs', () => {
    const result = buildRobots({ ENVIRONMENT: 'production', SITE_URL: siteUrl });
    expect(result.sitemap).toEqual(siteUrl + 'sitemap.xml');
    expect(result.rules.disallow).toEqual(expect.arrayContaining(['/api', '/admin', '/admin-giris', '/tr/checkout', '/en/ara', '/ar/favoriler', '/tr/newsletter', '/en/library']));
  });
});
