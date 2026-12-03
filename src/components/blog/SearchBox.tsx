import { getTranslations } from 'next-intl/server';

/** Plain GET form to /{locale}/ara: works without JavaScript, the query stays shareable. */
export async function SearchBox({ locale, defaultValue = '' }: { locale: string; defaultValue?: string }) {
  const t = await getTranslations('Search');
  return (
    <form role="search" action={`/${locale}/ara`} method="get" className="mt-6 flex max-w-xl gap-2">
      <label htmlFor="recipe-search" className="sr-only">
        {t('label')}
      </label>
      <input
        id="recipe-search"
        name="q"
        type="search"
        defaultValue={defaultValue}
        maxLength={100}
        placeholder={t('placeholder')}
        className="min-h-12 flex-1 rounded-pill border border-edge bg-paper px-5 text-ui outline-none placeholder:text-muted focus-visible:border-terracotta"
      />
      <button type="submit" className="min-h-12 rounded-pill bg-terracotta px-6 text-ui font-semibold text-on-accent transition-colors duration-200 hover:bg-terracotta-deep">
        {t('submit')}
      </button>
    </form>
  );
}
