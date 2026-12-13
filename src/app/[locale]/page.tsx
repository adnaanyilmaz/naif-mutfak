import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { StoryCard } from '@/components/blog/StoryCard';
import { EbookCallout } from '@/components/commerce/EbookCallout';
import { HomeIntro } from '@/components/intro/HomeIntro';
import { IntroScript } from '@/components/intro/IntroScript';
import { VideoRecipeBlock } from '@/components/recipe/VideoRecipeBlock';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { listEbooks } from '@/services/catalog/catalog.service';
import { JsonLd } from '@/components/seo/JsonLd';
import { contentDeps } from '@/services/container';
import { getPublishedRecipe, listPosts } from '@/services/content/posts.service';
import { buildOrganizationJsonLd } from '@/services/seo/organization-jsonld';
import { loadSocialLinks } from './_server/social';
import { loadEbookStoreOpen } from './_server/store';

export const dynamic = 'force-dynamic';

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

function Arrow() {
  return (
    <span aria-hidden className="inline-block transition-transform duration-200 group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5">
      →
    </span>
  );
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const [t, m] = await Promise.all([getTranslations({ locale, namespace: 'Home' }), getTranslations({ locale, namespace: 'Metadata' })]);

  const deps = contentDeps();
  const [posts, ebooks, social, ebooksOpen] = await Promise.all([
    listPosts(deps, locale, { limit: 9 }),
    listEbooks(deps, locale),
    loadSocialLinks(),
    loadEbookStoreOpen(),
  ]);
  const organizationJsonLd = buildOrganizationJsonLd({ name: m('siteName'), siteUrl: deps.siteUrl, links: social });
  const [lead, ...latest] = posts;
  const featuredEbook = ebooks[0];
  const video = posts.find((p) => p.videoId !== null);
  const videoRecipe = video && await getPublishedRecipe(deps, locale, video.slug);

  return (
    <>
      <JsonLd json={organizationJsonLd} />
      <IntroScript />
      <HomeIntro skipLabel={t('introSkip')} />
      {/* Hero */}
      <section className="mx-auto grid max-w-page items-center gap-10 px-4 pt-10 pb-16 sm:px-6 md:pt-16 lg:grid-cols-12 lg:gap-14 lg:pb-24">
        <div className="lg:col-span-6">
          <p className="inline-flex items-center gap-2 rounded-pill bg-terracotta-tint px-3 py-1.5 text-[0.8125rem] font-semibold text-terracotta-deep">
            <span aria-hidden className="size-1.5 rounded-full bg-terracotta" />
            {t('eyebrow')}
          </p>
          <h1 className="mt-6 font-display text-display font-extrabold">{t('title')}</h1>
          <p className="mt-6 max-w-xl text-dek text-stone">{t('dek')}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              href="/blog"
              className="group inline-flex min-h-12 items-center gap-2 rounded-pill bg-terracotta px-6 text-ui font-semibold text-on-accent transition-colors duration-200 hover:bg-terracotta-deep"
            >
              {t('cta')}
              <Arrow />
            </Link>
            {ebooksOpen && (
              <Link
                href="/ebooks"
                className="inline-flex min-h-12 items-center rounded-pill border border-edge bg-paper px-6 text-ui font-semibold transition-colors duration-200 hover:border-charcoal"
              >
                {t('ctaSecondary')}
              </Link>
            )}
          </div>
        </div>
        {lead && (
          <div className="lg:col-span-6">
            <p className="mb-3 text-eyebrow font-semibold text-muted uppercase arabic:normal-case">{t('featured')}</p>
            <StoryCard post={lead} size="feature" />
          </div>
        )}
      </section>

      {/* Latest */}
      {latest.length > 0 && (
        <section aria-labelledby="latest-title" className="mx-auto max-w-page px-4 pb-16 sm:px-6 md:pb-24">
          <div className="flex items-end justify-between gap-4">
            <h2 id="latest-title" className="font-display text-h2 font-extrabold">
              {t('latest')}
            </h2>
            <Link href="/blog" className="group inline-flex min-h-11 shrink-0 items-center gap-1.5 text-ui font-semibold text-terracotta-deep hover:text-charcoal">
              {t('viewAll')}
              <Arrow />
            </Link>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3 xl:grid-cols-4">
            {latest.map((p) => (
              <StoryCard key={p.id} post={p} />
            ))}
          </div>
        </section>
      )}

      {video?.videoId && (
        <section aria-labelledby="video-title" className="mx-auto max-w-page px-4 pb-16 sm:px-6 md:pb-24">
          <h2 id="video-title" className="font-display text-h2 font-extrabold">
            {t('videoTitle')}
          </h2>
          <div className="mt-8">
            <VideoRecipeBlock
              youtubeId={video.videoId}
              ingredients={videoRecipe?.recipe.ingredients ?? []}
              title={video.title}
              summary={video.dek}
              totalMinutes={video.totalMinutes}
              difficulty={video.difficulty}
              headingLevel="h3"
              action={
                <Link
                  href={`/blog/${video.slug}`}
                  className="group inline-flex min-h-11 items-center gap-2 rounded-pill border border-edge bg-paper px-5 text-ui font-semibold transition-colors duration-200 hover:border-charcoal"
                >
                  {t('readRecipe')}
                  <Arrow />
                </Link>
              }
            />
          </div>
        </section>
      )}

      {featuredEbook && (
        <section aria-label={t('ebookEyebrow')} className="mx-auto max-w-page px-4 pb-16 sm:px-6 md:pb-24">
          <EbookCallout ebook={featuredEbook} variant="full" eyebrow={t('ebookEyebrow')} />
        </section>
      )}
    </>
  );
}
