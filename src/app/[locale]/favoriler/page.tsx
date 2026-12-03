import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { FavoritesList } from '@/components/recipe/FavoritesList';
import { routing } from '@/i18n/routing';
import { loadRecipePageSettings } from '../_server/recipe-page';

export const dynamic = 'force-dynamic';

interface FavoritesPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: FavoritesPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Favorites' });
  return { title: t('title'), robots: { index: false, follow: true } };
}

export default async function FavoritesPage({ params }: FavoritesPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  if (!(await loadRecipePageSettings()).favorites) notFound();
  const t = await getTranslations({ locale, namespace: 'Favorites' });

  return (
    <div className="mx-auto max-w-page px-4 pt-10 pb-12 sm:px-6 md:pt-16 md:pb-16 lg:px-8">
      <header className="max-w-content">
        <h1 className="font-display text-h1 font-extrabold">{t('title')}</h1>
        <p className="mt-4 text-dek text-stone">{t('dek')}</p>
      </header>
      <FavoritesList />
    </div>
  );
}
