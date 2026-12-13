import { useTranslations } from 'next-intl';

export function LoadingSkeleton({ kind }: { kind: 'recipes' | 'article' | 'books' }) {
  const t = useTranslations('Loading');
  const books = kind === 'books';
  const article = kind === 'article';
  return (
    <div role="status" className="mx-auto max-w-page px-4 py-10 sm:px-6 md:py-16">
      <span className="sr-only">{t('label')}</span>
      <div className="nm-skeleton" aria-hidden>
        <div className={`max-w-content space-y-4 ${article ? 'mx-auto' : ''}`}>
          <div className="h-12 w-2/3 rounded-2xl bg-sand" />
          <div className="h-5 w-5/6 rounded-pill bg-sand" />
          {!books && <div className="h-12 w-1/2 rounded-pill bg-sand" />}
        </div>
        {article ? (
          <div className="mx-auto mt-10 aspect-[16/10] max-w-wide rounded-[2rem] bg-sand" />
        ) : (
          <div className={`mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 ${books ? '' : 'xl:grid-cols-4'}`}>
            {Array.from({ length: books ? 3 : 8 }, (_, i) => (
              <div key={i} className="space-y-4 rounded-card bg-paper p-3">
                <div className={`rounded-2xl bg-sand ${books ? 'aspect-[3/4]' : 'aspect-[4/3]'}`} />
                <div className="h-5 w-3/4 rounded-pill bg-sand" />
                <div className="h-4 w-1/2 rounded-pill bg-sand" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
