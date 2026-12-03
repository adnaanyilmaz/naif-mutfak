'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

const item =
  'inline-flex min-h-11 items-center rounded-pill border border-edge bg-paper px-4 text-ui font-semibold transition-colors duration-200 ease-editorial hover:border-charcoal';

export function ShareBar({ url, whatsapp, pinterest }: { url: string; whatsapp: string; pinterest: string }) {
  const t = useTranslations('Article');
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div role="group" aria-label={t('share')} className="flex flex-wrap items-center gap-2">
      <span className="me-1 text-ui font-semibold text-stone">{t('share')}</span>
      <a className={item} href={whatsapp} target="_blank" rel="noopener noreferrer">
        WhatsApp
      </a>
      <a className={item} href={pinterest} target="_blank" rel="noopener noreferrer">
        Pinterest
      </a>
      <button type="button" className={item} onClick={copy}>
        <span aria-live="polite">{copied ? t('linkCopied') : t('copyLink')}</span>
      </button>
    </div>
  );
}
