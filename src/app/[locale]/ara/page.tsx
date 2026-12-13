import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { StoryCard } from '@/components/blog/StoryCard';
import { getCategoryLabeler } from '@/i18n/category-label';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { contentDeps } from '@/services/container';
import { CATEGORY_KEYS } from '@/services/content/category';
import { hasCriteria, searchRecipes } from '@/services/content/search';
import { DIET_TAGS } from '@/services/recipe/diet';
import { DIFFICULTIES } from '@/validators/admin/post';
import { MAX_MINUTES_OPTIONS, searchFormSchema, searchQuerySchema } from '@/validators/search';
import { loadRecipePageSettings } from '../_server/recipe-page';

export const dynamic = 'force-dynamic';

interface SearchPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: SearchPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Search' });
  return { title: t('title'), robots: { index: false, follow: true } };
}

const select = 'mt-1 min-h-12 w-full rounded-2xl border border-edge bg-paper px-3 text-ui';

export default async function SearchPage({ params, searchParams }: SearchPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  if (!(await loadRecipePageSettings()).search) notFound();

  const raw = await searchParams;
  const invalid = !searchFormSchema.safeParse(raw).success;
  const { page, ...filters } = searchQuerySchema.parse(raw);
  const [t, tr, td, label, result] = await Promise.all([
    getTranslations({ locale, namespace: 'Search' }),
    getTranslations({ locale, namespace: 'Recipe' }),
    getTranslations({ locale, namespace: 'Diet' }),
    getCategoryLabeler(locale),
    invalid ? null : searchRecipes(contentDeps(), locale, filters, page),
  ]);

  const pageLink = (n: number) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(raw)) if (typeof v === 'string' && v && k !== 'sayfa') qs.set(k, v);
    if (n > 1) qs.set('sayfa', String(n));
    return `/ara?${qs.toString()}`;
  };
  const difficultyLabel = { easy: tr('difficultyEasy'), medium: tr('difficultyMedium'), advanced: tr('difficultyAdvanced') };

  return (
    <div className="mx-auto max-w-page px-4 pt-10 pb-12 sm:px-6 md:pt-16 md:pb-16 lg:px-8">
      <h1 className="font-display text-h1 font-extrabold">{t('title')}</h1>

      <form role="search" action={`/${locale}/ara`} method="get" className="mt-6 space-y-4 rounded-[1.5rem] border border-hairline bg-paper p-4 sm:p-6">
        <div className="flex gap-2">
          <label htmlFor="q" className="sr-only">
            {t('label')}
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={filters.q ?? ''}
            maxLength={100}
            placeholder={t('placeholder')}
            className="min-h-12 min-w-0 flex-1 rounded-pill border border-edge bg-cream px-5 text-ui outline-none placeholder:text-muted focus-visible:border-terracotta"
          />
          <button type="submit" className="min-h-12 rounded-pill bg-terracotta px-6 text-ui font-semibold text-on-accent hover:bg-terracotta-deep">
            {t('submit')}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <label className="text-[0.8125rem] font-semibold text-stone">
            {t('time')}
            <select name="sure" defaultValue={filters.maxMinutes ? String(filters.maxMinutes) : ''} className={select}>
              <option value="">{t('any')}</option>
              {MAX_MINUTES_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {t('upTo', { minutes: m })}
                </option>
              ))}
            </select>
          </label>
          <label className="text-[0.8125rem] font-semibold text-stone">
            {tr('difficulty')}
            <select name="zorluk" defaultValue={filters.difficulty ?? ''} className={select}>
              <option value="">{t('any')}</option>
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {difficultyLabel[d]}
                </option>
              ))}
            </select>
          </label>
          <label className="text-[0.8125rem] font-semibold text-stone">
            {t('diet')}
            <select name="etiket" defaultValue={filters.diet ?? ''} className={select}>
              <option value="">{t('any')}</option>
              {DIET_TAGS.map((d) => (
                <option key={d} value={d}>
                  {td(d)}
                </option>
              ))}
            </select>
          </label>
          <label className="text-[0.8125rem] font-semibold text-stone">
            {t('category')}
            <select name="kategori" defaultValue={filters.category ?? ''} className={select}>
              <option value="">{t('any')}</option>
              {CATEGORY_KEYS.map((c) => (
                <option key={c} value={c}>
                  {label(c) ?? c}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="inline-flex min-h-11 items-center gap-2 text-ui">
          <input type="checkbox" name="video" value="1" defaultChecked={filters.video === true} className="size-5 accent-terracotta" />
          {t('videoOnly')}
        </label>
      </form>

      <div aria-live="polite">
        {!result || (hasCriteria(filters) && result.results.length === 0) ? (
          <section className="mt-10 rounded-card border border-hairline bg-paper p-6">
            <h2 className="font-display text-h3 font-bold">{t(!result || result.total > 0 ? 'invalid' : 'none')}</h2>
            <p className="mt-2 text-stone">{t(!result || result.total > 0 ? 'invalidHint' : 'retry')}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href={`/${locale}/ara`} className="inline-flex min-h-11 items-center rounded-pill bg-terracotta px-5 font-semibold text-on-accent hover:bg-terracotta-deep">
                {t('clear')}
              </a>
              <Link href="/blog" className="inline-flex min-h-11 items-center rounded-pill border border-edge px-5 font-semibold hover:bg-linen">
                {t('browse')}
              </Link>
            </div>
          </section>
        ) : !hasCriteria(filters) ? (
          <p className="mt-10 text-stone">{t('hint')}</p>
        ) : (
          <>
            <p className="mt-8 text-ui font-semibold text-stone">{t('count', { count: result.total })}</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3 xl:grid-cols-4">
              {result.results.map((p, i) => (
                <StoryCard key={p.id} post={p} priority={i < 2} />
              ))}
            </div>
          </>
        )}
      </div>

      {result && result.results.length > 0 && (result.page > 1 || result.hasNext) && (
        <nav aria-label={t('pages')} className="mt-10 flex justify-between gap-4">
          {result.page > 1 ? (
            <Link href={pageLink(result.page - 1)} className="inline-flex min-h-11 items-center rounded-pill border border-edge px-5 font-semibold">
              {t('prev')}
            </Link>
          ) : (
            <span />
          )}
          {result.hasNext && (
            <Link href={pageLink(result.page + 1)} className="inline-flex min-h-11 items-center rounded-pill border border-edge px-5 font-semibold">
              {t('next')}
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
