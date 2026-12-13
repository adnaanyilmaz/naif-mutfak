'use client';

import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { downloadTokenResponseSchema } from '@/validators/order-status-response';

export function LibraryDownload({ token, remaining }: { token: string; remaining: number }) {
  const t = useTranslations('Checkout');
  const router = useRouter();
  const [state, setState] = useState<'idle' | 'busy' | 'error'>('idle');

  async function download() {
    setState('busy');
    try {
      const response = await fetch('/api/download/token', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ libToken: token }),
      });
      const { url } = downloadTokenResponseSchema.parse(await response.json());
      window.location.assign(url);
      // Refresh the server summary once the browser has started the attachment request.
      window.setTimeout(() => { router.refresh(); setState('idle'); }, 1500);
    } catch {
      setState('error');
      router.refresh();
    }
  }

  return (
    <div className="mt-7 flex flex-wrap items-center gap-3">
      <button onClick={download} disabled={state === 'busy'} className="min-h-12 rounded-pill bg-terracotta px-6 font-semibold text-on-accent hover:bg-terracotta-deep disabled:opacity-60">
        {state === 'busy' ? t('downloading') : t('download')}
      </button>
      <span className="text-sm text-muted">{t('downloadsLeft', { n: remaining })}</span>
      {state === 'error' && <p role="alert" className="text-danger">{t('downloadError')}</p>}
    </div>
  );
}
