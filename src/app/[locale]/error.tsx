'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

export default function LocaleError({ retry }: { retry: () => void }) {
  const t = useTranslations('PageError');
  const notFound = useTranslations('NotFound');
  return (
    <section className="mx-auto max-w-content px-6 py-24 text-center">
      <h1 className="font-display text-h2 font-extrabold">{t('title')}</h1>
      <p className="mt-4 text-dek text-stone">{t('body')}</p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-ui font-semibold">
        <button
          type="button"
          onClick={() => retry()}
          className="min-h-12 rounded-pill bg-terracotta px-6 text-on-accent hover:bg-terracotta-deep"
        >
          {t('retry')}
        </button>
        <Link href="/" className="text-terracotta-deep underline underline-offset-4">
          {notFound('back')}
        </Link>
      </div>
    </section>
  );
}
