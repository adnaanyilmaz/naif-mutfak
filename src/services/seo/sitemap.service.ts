import { DEFAULT_LOCALE, LOCALES, type Locale } from '@/i18n/config';
import type { SitemapRepo } from '@/repositories/sitemap';
import { findCategory } from '@/services/content/category';
import { blogPath, categoryPath } from '@/services/content/posts.service';
import type { AppEnv } from '@/validators/env';

export interface SitemapDeps {
  siteUrl: string;
  repo: SitemapRepo;
  ebooksEnabled: () => Promise<boolean>;
}

export async function buildSitemap({ siteUrl, repo, ebooksEnabled }: SitemapDeps) {
  const base = siteUrl.replace(/\/+$/, '');
  const groups = new Map<string, Record<string, string>>();

  function add(group: string, locale: Locale, path: string) {
    const languages = groups.get(group) ?? {};
    languages[locale] = base + path;
    groups.set(group, languages);
  }

  const open = await ebooksEnabled();
  for (const locale of LOCALES) {
    for (const path of ['', '/blog', '/about', '/privacy']) add(path, locale, `/${locale}${path}`);
    if (open) {
      for (const path of ['/ebooks', '/terms', '/refund']) add(path, locale, `/${locale}${path}`);
    }
  }

  for (const { id, slug, category, locale } of await repo.publishedPosts()) {
    add(`post:${id}`, locale, blogPath(locale, encodeURIComponent(slug)));
    const key = findCategory(category);
    if (key) add(`category:${key}`, locale, categoryPath(locale, key));
  }

  if (open) {
    // The catalog falls back to Turkish independently for the copy and the PDF.
    for (const { slug, translation, edition } of await repo.activeEditions()) {
      for (const locale of LOCALES) {
        if ((translation === locale || translation === DEFAULT_LOCALE) && (edition === locale || edition === DEFAULT_LOCALE)) {
          add(`ebook:${slug}`, locale, `/${locale}/ebooks/${encodeURIComponent(slug)}`);
        }
      }
    }
  }

  return Array.from(groups.values()).flatMap((languages) =>
    Object.values(languages).map((url) => ({ url, alternates: { languages } })),
  );
}

export function buildRobots(env: Pick<AppEnv, 'ENVIRONMENT' | 'SITE_URL'>) {
  if (env.ENVIRONMENT !== 'production') return { rules: { userAgent: '*', disallow: '/' } };
  const privatePaths = ['/checkout', '/newsletter', '/library', '/ara', '/favoriler'];
  const disallow = [
    '/admin', '/admin-giris', '/api', ...privatePaths,
    ...LOCALES.flatMap((locale) => privatePaths.map((path) => `/${locale}${path}`)),
  ];
  return { rules: { userAgent: '*', disallow }, sitemap: new URL('/sitemap.xml', env.SITE_URL).href };
}
