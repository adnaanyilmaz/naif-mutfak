import { publicContentDeps } from '../../_server/store';
import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { MarkdownBody } from '@/components/blog/MarkdownBody';
import { ShareBar } from '@/components/blog/ShareBar';
import { FavoriteButton } from '@/components/recipe/FavoriteButton';
import { StoryCard } from '@/components/blog/StoryCard';
import { NewsletterForm } from '@/components/newsletter/NewsletterForm';
import { RecipeMeta } from '@/components/blog/RecipeMeta';
import { EditorialImage } from '@/components/media/EditorialImage';
import { RecipeCard } from '@/components/recipe/RecipeCard';
import { VideoRecipeBlock } from '@/components/recipe/VideoRecipeBlock';
import { JsonLd } from '@/components/seo/JsonLd';
import { LOCALE_META, type Locale } from '@/i18n/config';
import { getCategoryLabeler } from '@/i18n/category-label';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { AuthorBox } from '@/components/community/AuthorBox';
import { CommentsSection } from '@/components/community/CommentsSection';
import { Stars } from '@/components/community/Stars';
import { authorDeps, commentsDeps, turnstileSiteKey } from '@/services/container';
import { getCommentsView } from '@/services/community/comments.service';
import { authorView, getAuthor } from '@/services/settings/author.service';
import { loadRecipePageSettings } from '../../_server/recipe-page';
import { findCategory } from '@/services/content/category';
import { blogPath, categoryPath, getArticle, listRelatedPosts } from '@/services/content/posts.service';
import { buildShareLinks } from '@/services/content/share';
import { buildBreadcrumbJsonLd } from '@/services/seo/breadcrumb-jsonld';
import { serializeJsonLd } from '@/services/seo/jsonld';

interface ArticlePageProps {
  params: Promise<{ locale: string; slug: string }>;
}

const loadAuthor = cache(() => getAuthor(authorDeps()));

const loadArticle = cache(async (locale: Locale, slug: string) => {
  const [a, c, r, show, author] = await Promise.all([
    getTranslations({ locale, namespace: 'Article' }),
    getCategoryLabeler(locale),
    getTranslations({ locale, namespace: 'Recipe' }),
    loadRecipePageSettings(),
    loadAuthor(),
  ]);
  const { comments } = commentsDeps();
  const deps = show.comments && show.ratings ? { ...publicContentDeps(), ratingSummary: (id: string) => comments.ratingSummary(id) } : publicContentDeps();
  return getArticle(deps, locale, slug, {
    authorName: author.name || a('author'),
    categoryLabel: c,
    yieldLabel: (count, unit) => (unit ? r('yieldUnit', { count, unit }) : r('yield', { count })),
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

  const [t, r, c, format, header, news, show] = await Promise.all([
    getTranslations({ locale, namespace: 'Article' }),
    getTranslations({ locale, namespace: 'Recipe' }),
    getCategoryLabeler(locale),
    getFormatter({ locale }),
    getTranslations({ locale, namespace: 'Header' }),
    getTranslations({ locale, namespace: 'Newsletter' }),
    loadRecipePageSettings(),
  ]);
  const { post, recipe } = article;
  const category = findCategory(post.category);
  const categoryLabel = c(post.category);
  const [commentsView, author] = await Promise.all([
    show.comments ? getCommentsView(commentsDeps(), post.id, locale, article.rating ?? { average: 0, count: 0 }) : Promise.resolve(null),
    loadAuthor(),
  ]);
  const authorBox = show.author ? authorView(author, locale, publicContentDeps().mediaBaseUrl) : null;
  const related = show.related ? await listRelatedPosts(publicContentDeps(), locale, post) : [];
  const share = buildShareLinks({ url: article.canonicalUrl, title: post.title, imageUrl: post.imageUrl });
  const origin = new URL(article.canonicalUrl).origin;
  const crumbs = [
    { name: header('recipes'), path: '/blog', url: `${origin}/${locale}/blog` },
    ...(category && categoryLabel ? [{ name: categoryLabel, path: `/blog/kategori/${category}`, url: `${origin}${categoryPath(locale, category)}` }] : []),
  ];
  const breadcrumbJsonLd = serializeJsonLd(buildBreadcrumbJsonLd([...crumbs, { name: post.title, url: article.canonicalUrl }]));
  const formatDate = (iso: string) => format.dateTime(new Date(iso), { dateStyle: 'long', numberingSystem: LOCALE_META[locale].numberingSystem });
  const updated = show.updatedDate && post.publishedAt && post.updatedAt.slice(0, 10) > post.publishedAt.slice(0, 10) ? post.updatedAt : null;

  return (
    <article className="pb-16 md:pb-24">
      {article.jsonLd && <JsonLd json={article.jsonLd} />}
      <JsonLd json={breadcrumbJsonLd} />

      {/* DESIGN.md › Blog Article Layout: category link, title, dek, byline · date · reading time, then actions. */}
      <header className="mx-auto max-w-content px-4 pt-10 sm:px-6 md:pt-16 print:hidden">
        <nav aria-label={t('breadcrumb')}>
          <ol className="flex flex-wrap items-center gap-2 text-[0.8125rem] font-semibold">
            {crumbs.map((crumb, i) => (
              <li key={crumb.path} className="flex items-center gap-2">
                {i > 0 && (
                  <span aria-hidden className="inline-block text-muted rtl:-scale-x-100">
                    ›
                  </span>
                )}
                <Link
                  href={crumb.path}
                  className="inline-flex min-h-11 items-center rounded-pill bg-terracotta-tint px-3 text-terracotta-deep transition-colors duration-200 hover:bg-linen"
                >
                  {crumb.name}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
        <h1 className="mt-5 font-display text-h1 font-extrabold">{post.title}</h1>
        {post.dek && <p className="mt-5 text-dek text-stone">{post.dek}</p>}
        <p className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.875rem] font-medium text-muted">
          <span>{author.name || t('author')}</span>
          {post.publishedAt && (
            <>
              <span aria-hidden>·</span>
              <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
            </>
          )}
          {updated && (
            <>
              <span aria-hidden>·</span>
              <span>{t('updatedOn', { date: formatDate(updated) })}</span>
            </>
          )}
          <span aria-hidden>·</span>
          <span>{t('readingTime', { minutes: article.readingMinutes })}</span>
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <RecipeMeta totalMinutes={post.totalMinutes} difficulty={post.difficulty} tone="chip" />
          {show.ratings && commentsView && commentsView.summary.count > 0 && (
            <a href="#comments" className="inline-flex min-h-11 items-center gap-2 text-[0.875rem] font-semibold text-stone hover:text-charcoal">
              <Stars value={commentsView.summary.average} />
              {t('ratingLink', { average: format.number(commentsView.summary.average, { maximumFractionDigits: 1, numberingSystem: LOCALE_META[locale].numberingSystem }), count: commentsView.summary.count })}
            </a>
          )}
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
            {show.favorites && <FavoriteButton postId={post.id} />}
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
            ingredients={recipe.ingredients}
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
          <RecipeCard slug={post.slug} recipe={recipe} showTimers={show.timers} showCookMode={show.cookMode} showDiet={show.diet} showNutrition={show.nutrition} />
        </div>
      )}

      {show.share && (
        <div className="mx-auto mt-10 max-w-content px-4 sm:px-6 print:hidden">
          <ShareBar url={article.canonicalUrl} whatsapp={share.whatsapp} pinterest={share.pinterest} />
        </div>
      )}

      {show.newsletter && (
        <section aria-labelledby="recipe-newsletter" className="mx-auto mt-12 max-w-content px-4 sm:px-6 print:hidden">
          <div className="rounded-[2rem] bg-terracotta-tint p-6 sm:p-8">
            <h2 id="recipe-newsletter" className="font-display text-h3 font-extrabold">
              {news('title')}
            </h2>
            <p className="mt-2 mb-5 text-stone">{news('dek')}</p>
            <NewsletterForm source="recipe_card" />
          </div>
        </section>
      )}

      {authorBox && <AuthorBox author={authorBox} />}

      {commentsView && <CommentsSection postId={post.id} locale={locale} view={commentsView} ratings={show.ratings} siteKey={turnstileSiteKey()} />}

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="mx-auto mt-16 max-w-page px-4 sm:px-6 print:hidden">
          <h2 id="related-title" className="font-display text-h2 font-extrabold">
            {t('related')}
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
            {related.map((p) => (
              <StoryCard key={p.id} post={p} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
