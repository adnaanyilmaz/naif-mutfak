import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { cache } from 'react';
import { PrintDialog } from '@/components/recipe/PrintDialog';
import { RecipeCard } from '@/components/recipe/RecipeCard';
import { routing } from '@/i18n/routing';
import { contentDeps } from '@/services/container';
import { getPublishedRecipe } from '@/services/content/posts.service';
import { slugSchema } from '@/validators/admin/post';
import { printQuerySchema } from '@/validators/recipe-print';
import { loadRecipePageSettings } from '../../../_server/recipe-page';

interface PrintProps {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const loadRecipe = cache(async (locale: string, slug: string) => {
  if (!hasLocale(routing.locales, locale) || !slugSchema.safeParse(slug).success) notFound();
  const result = await getPublishedRecipe(contentDeps(), locale, slug);
  if (!result) notFound();
  return result;
});

export async function generateMetadata({ params }: PrintProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const { canonicalUrl, recipe } = await loadRecipe(locale, slug);
  return { title: recipe.title, robots: { index: false, follow: true }, alternates: { canonical: canonicalUrl } };
}

export default async function PrintPage({ params, searchParams }: PrintProps) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const query = printQuerySchema.safeParse(await searchParams);
  if (!query.success) notFound();
  const [{ recipe, canonicalUrl }, show] = await Promise.all([loadRecipe(locale, slug), loadRecipePageSettings()]);
  const url = new URL(canonicalUrl);

  return (
    <div className="recipe-print mx-auto max-w-[48rem] px-4 py-6 print:max-w-none print:p-0">
      <RecipeCard
        recipe={recipe}
        slug={slug}
        showTimers={false}
        showCookMode={false}
        showDiet={show.diet}
        showNutrition={show.nutrition}
        print={{ servings: query.data.s ?? recipe.baseServings, unit: query.data.u }}
      />
      <footer dir="ltr" className="mt-6 border-t pt-3 text-center text-ui wrap-anywhere">
        {url.host}{decodeURIComponent(url.pathname)}
      </footer>
      <PrintDialog />
    </div>
  );
}
