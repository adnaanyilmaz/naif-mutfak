import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { CategoryGrid } from '@/components/blog/CategoryGrid';
import { SearchBox } from '@/components/blog/SearchBox';
import { getCategoryLabeler } from '@/i18n/category-label';
import { routing } from '@/i18n/routing';
import { contentDeps } from '@/services/container';
import { listCategoryTiles } from '@/services/content/posts.service';
import { loadRecipePageSettings } from '../_server/recipe-page';

export const dynamic = 'force-dynamic';

interface BlogPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: BlogPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Blog' });
  return {
    title: t('metaTitle'),
    description: t('dek'),
    alternates: { languages: Object.fromEntries(routing.locales.map((l) => [l, `/${l}/blog`])) },
  };
}

export default async function BlogArchivePage({ params }: BlogPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const [t, label, tiles, show] = await Promise.all([
    getTranslations({ locale, namespace: 'Blog' }),
    getCategoryLabeler(locale),
    listCategoryTiles(contentDeps(), locale),
    loadRecipePageSettings(),
  ]);

  return (
    <div className="mx-auto max-w-page px-4 pt-10 pb-12 sm:px-6 md:pt-16 md:pb-16 lg:px-8">
      <header className="max-w-content">
        <h1 className="font-display text-h1 font-extrabold">{t('title')}</h1>
        <p className="mt-4 text-dek text-stone">{t('dek')}</p>
        {show.search && <SearchBox locale={locale} />}
      </header>
      {tiles.length === 0 ? (
        <p className="mt-16 text-ui text-stone">{t('empty')}</p>
      ) : (
        <CategoryGrid tiles={tiles.map((tile) => ({ ...tile, label: label(tile.category) ?? tile.category }))} />
      )}
    </div>
  );
}
