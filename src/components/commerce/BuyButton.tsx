'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { checkoutResponseSchema } from '@/validators/checkout-response';
import { openCheckoutOverlay } from './open-overlay';

interface BuyButtonProps {
  variantId: string;
  productTitle: string;
  placement: 'callout' | 'storefront';
  size?: 'md' | 'sm';
  /** Stretch to the container (phones, sale block). */
  fullWidth?: boolean;
}

type State = { kind: 'idle' } | { kind: 'loading' } | { kind: 'error'; message: 'error' | 'unavailable' | 'rateLimited' };

export function BuyButton({ variantId, productTitle, placement, size = 'md', fullWidth = false }: BuyButtonProps) {
  const t = useTranslations('Ebooks');
  const locale = useLocale();
  const [state, setState] = useState<State>({ kind: 'idle' });

  async function onClick() {
    setState({ kind: 'loading' });
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variantId, locale }),
      });
      const body = checkoutResponseSchema.safeParse(await res.json().catch(() => null));
      if (!body.success || !body.data.ok) {
        const code = body.success && !body.data.ok ? body.data.error : null;
        setState({ kind: 'error', message: code === 'provider_not_configured' ? 'unavailable' : code === 'rate_limited' ? 'rateLimited' : 'error' });
        return;
      }
      await openCheckoutOverlay(body.data.checkout, `/${locale}/checkout/success`);
      setState({ kind: 'idle' });
    } catch {
      setState({ kind: 'error', message: 'error' });
    }
  }

  const loading = state.kind === 'loading';
  // DESIGN.md › button-buy: 52px pill, press = scale(0.97) for 150ms (colour only under reduced motion).
  const height = size === 'sm' ? 'min-h-11 px-4' : 'min-h-[3.25rem] px-7';
  const width = fullWidth ? 'w-full justify-center' : '';

  return (
    <div className={`flex flex-col gap-2 ${fullWidth ? 'items-stretch' : 'items-start'}`} data-placement={placement}>
      <button
        type="button"
        onClick={onClick}
        disabled={loading}
        aria-label={t('buyFor', { title: productTitle })}
        aria-busy={loading}
        className={`${height} ${width} inline-flex items-center gap-2 rounded-pill bg-terracotta text-ui font-semibold text-on-accent transition-[transform,background-color] duration-150 ease-editorial hover:bg-terracotta-deep active:bg-terracotta-deep motion-safe:active:scale-[0.97] disabled:cursor-progress disabled:opacity-80`}
      >
        {loading && (
          <span aria-hidden className="size-4 animate-spin rounded-pill border-2 border-current border-t-transparent" />
        )}
        {loading ? t('loading') : t('buy')}
        {!loading && (
          <span aria-hidden className="inline-block rtl:-scale-x-100">
            →
          </span>
        )}
      </button>
      <p role="status" aria-live="polite" className="text-[0.8125rem] text-danger empty:hidden">
        {state.kind === 'error' ? t(state.message) : ''}
      </p>
    </div>
  );
}
