'use client';

import { usePathname } from 'next/navigation';
import { DEFAULT_LOCALE, getDirection, isLocale } from '@/i18n/config';
import ar from '../../messages/ar.json';
import en from '../../messages/en.json';
import tr from '../../messages/tr.json';

const messages = { tr: tr.PageError, en: en.PageError, ar: ar.PageError };

export default function GlobalError({ retry }: { retry: () => void }) {
  const segment = usePathname()?.split('/')[1];
  const locale = isLocale(segment) ? segment : DEFAULT_LOCALE;
  const copy = messages[locale];
  return (
    <html lang={locale} dir={getDirection(locale)}>
      <body>
        <h1>{copy.title}</h1>
        <button type="button" onClick={() => retry()}>{copy.retry}</button>
      </body>
    </html>
  );
}
