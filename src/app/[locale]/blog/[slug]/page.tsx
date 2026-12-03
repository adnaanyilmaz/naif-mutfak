import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { MarkdownBody } from '@/components/blog/MarkdownBody';
import { RecipeMeta } from '@/components/blog/RecipeMeta';
import { EditorialImage } from '@/components/media/EditorialImage';
import { RecipeCard } from '@/components/recipe/RecipeCard';
import { VideoRecipeBlock } from '@/components/recipe/VideoRecipeBlock';
import { JsonLd } from '@/components/seo/JsonLd';
import { LOCALE_META, type Locale } from '@/i18n/config';
import { getCategoryLabeler } from '@/i18n/category-label';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { contentDeps } from '@/services/container';
import { findCategory } from '@/services/content/category';
import { blogPath, getArticle } from '@/services/content/posts.service';

export const dynamic = 'force-dynamic';

interface ArticlePageProps {
  params: Promise<{ locale: string; slug: string }>;
}

const loadArticle = cache(async (locale: Locale, slug: string) => {
  const [a, c, r] = await Promise.all([
    getTranslations({ locale, namespace: 'Article' }),
    getCategoryLabeler(locale),
    getTranslations({ locale, namespace: 'Recipe' }),
  ]);
  return getArticle(contentDeps(), locale, slug, {
    authorName: a('author'),
    categoryLabel: c,
    yieldLabel: (count) => r('yield', { count }),
  });
});

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const article = await loadArticle(locale, slug);
  if (!article) return {};
  const { post } = article;
  return {
    title: post.seoTitle ?? post.title,
    description: post.seoDescription ?? post.dek ?? undefined,
    alternates: {
      canonical: article.canonicalUrl,
      languages: Object.fromEntries(article.alternates.map((alt) => [alt.locale, blogPath(alt.locale, alt.slug)])),
    },
    openGraph: {
      type: 'article',
      title: post.title,
      description: post.dek ?? undefined,
      locale: LOCALE_META[locale].ogLocale,
      url: article.canonicalUrl,
      ...(post.publishedAt ? { publishedTime: post.publishedAt } : {}),
      ...(post.imageUrl ? { images: [{ url: post.imageUrl, alt: post.imageAlt }] } : {}),
    },
  };
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const article = await loadArticle(locale, slug);
  if (!article) notFound();

  const [t, r, c, format] = await Promise.all([
    getTranslations({ locale, namespace: 'Article' }),
    getTranslations({ locale, namespace: 'Recipe' }),
    getCategoryLabeler(locale),
    getFormatter({ locale }),
  ]);
  const { post, recipe } = article;
  const category = findCategory(post.category);
  const categoryLabel = c(post.category);

  return (
    <article className="pb-16 md:pb-24">
      {article.jsonLd && <JsonLd json={article.jsonLd} />}

      {/* DESIGN.md › Blog Article Layout: category link, title, dek, byline · date · reading time, then actions. */}
      <header className="mx-auto max-w-content px-4 pt-10 sm:px-6 md:pt-16 print:hidden">
        {category && categoryLabel && (
          <Link
            href={`/blog/kategori/${category}`}
            className="inline-flex min-h-9 items-center rounded-pill bg-terracotta-tint px-3 text-[0.8125rem] font-semibold text-terracotta-deep transition-colors duration-200 hover:bg-linen"
          >
            {categoryLabel}
          </Link>
        )}
        <h1 className="mt-5 font-display text-h1 font-extrabold">{post.title}</h1>
        {post.dek && <p className="mt-5 text-dek text-stone">{post.dek}</p>}
        <p className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.875rem] font-medium text-muted">
          <span>{t('author')}</span>
          {post.publishedAt && (
            <>
              <span aria-hidden>·</span>
              <time dateTime={post.publishedAt}>
                {format.dateTime(new Date(post.publishedAt), { dateStyle: 'long', numberingSystem: LOCALE_META[locale].numberingSystem })}
              </time>
            </>
          )}
          <span aria-hidden>·</span>
          <span>{t('readingTime', { minutes: article.readingMinutes })}</span>
        </p>
        <div className="mt-4">
          <RecipeMeta totalMinutes={post.totalMinutes} difficulty={post.difficulty} tone="chip" />
        </div>
        {recipe && (
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#recipe"
              className="inline-flex min-h-12 items-center gap-2 rounded-pill bg-terracotta px-6 text-ui font-semibold text-on-accent transition-colors duration-200 ease-editorial hover:bg-terracotta-deep"
            >
              {t('jumpToRecipe')}
              <span aria-hidden>↓</span>
            </a>
            {recipe.video && (
              <a
                href="#video"
                className="inline-flex min-h-12 items-center gap-2 rounded-pill border border-edge bg-paper px-6 text-ui font-semibold transition-colors duration-200 ease-editorial hover:border-charcoal"
              >
                <span aria-hidden>▶</span>
                {r('watchVideo')}
              </a>
            )}
          </div>
        )}
      </header>

      <div className="mx-auto mt-10 max-w-wide px-4 sm:px-6 md:mt-14 print:hidden">
        <EditorialImage src={post.imageUrl} alt={post.imageAlt} aspect="aspect-[16/10]" category={post.category} priority radius="rounded-[2rem]" />
      </div>

      <div className="mx-auto mt-12 max-w-content px-4 sm:px-6 md:mt-16 print:hidden">
        <MarkdownBody parsed={article.body} ebooks={article.ebooks} />
      </div>

      {recipe?.video && (
        <div className="mx-auto mt-16 max-w-wide px-4 sm:px-6">
          <VideoRecipeBlock
            id="video"
            youtubeId={recipe.video.youtubeId}
            title={post.title}
            summary={post.dek}
            totalMinutes={post.totalMinutes}
            difficulty={post.difficulty}
            action={
              <a
                href="#recipe"
                className="inline-flex min-h-11 items-center gap-2 rounded-pill border border-edge bg-paper px-5 text-ui font-semibold transition-colors duration-200 ease-editorial hover:border-charcoal"
              >
                {t('jumpToRecipe')}
                <span aria-hidden>↓</span>
              </a>
            }
          />
        </div>
      )}

      {recipe && (
        <div className="px-4 sm:px-6 print:px-0">
          <RecipeCard recipe={recipe} />
        </div>
      )}
    </article>
  );
}
