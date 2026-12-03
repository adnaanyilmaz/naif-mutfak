'use client';

import Script from 'next/script';
import { useLocale, useTranslations } from 'next-intl';
import { useId, useState, type FormEvent } from 'react';

type State = 'idle' | 'sending' | 'sent' | 'invalid' | 'captcha' | 'rate_limited' | 'error';

const field = 'mt-1 w-full rounded-2xl border border-edge bg-paper px-4 py-3 text-ui outline-none focus-visible:border-terracotta';

interface CommentFormProps {
  postId: string;
  ratings: boolean;
  /** Turnstile site key; null when the captcha is not configured. */
  siteKey: string | null;
}

export function CommentForm({ postId, ratings, siteKey }: CommentFormProps) {
  const t = useTranslations('Comments');
  const locale = useLocale();
  const id = useId();
  const [state, setState] = useState<State>('idle');
  const [rating, setRating] = useState<number | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      setState('invalid');
      return;
    }
    const data = new FormData(form);
    const text = (k: string) => {
      const v = data.get(k);
      return typeof v === 'string' ? v : '';
    };
    setState('sending');
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId, locale, name: text('name'), body: text('body'), rating, website: text('website'), token: text('cf-turnstile-response') }),
      });
      if (res.ok) {
        setState('sent');
        return;
      }
      setState(res.status === 429 ? 'rate_limited' : res.status === 400 ? (siteKey ? 'captcha' : 'invalid') : 'error');
    } catch {
      setState('error');
    }
  }

  if (state === 'sent') {
    return (
      <p role="status" className="mt-6 rounded-2xl bg-olive-tint px-5 py-4 text-ui font-medium text-olive">
        {t('sent')}
      </p>
    );
  }

  const message = { invalid: t('invalid'), captcha: t('captcha'), rate_limited: t('rateLimited'), error: t('error') }[state as 'invalid'] ?? '';

  return (
    <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4 rounded-[1.5rem] border border-hairline bg-paper p-5 sm:p-6">
      <h3 className="font-display text-h3 font-extrabold">{t('formTitle')}</h3>
      {ratings && (
        <fieldset>
          <legend className="text-[0.875rem] font-semibold">{t('yourRating')}</legend>
          <div className="mt-1 flex gap-1" role="radiogroup">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={t('stars', { count: n })}
                onClick={() => setRating(rating === n ? null : n)}
                className={`flex size-11 items-center justify-center rounded-pill text-[1.5rem] transition-transform duration-150 active:scale-90 ${rating !== null && n <= rating ? 'text-terracotta' : 'text-hairline hover:text-muted'}`}
              >
                ★
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <label htmlFor={`${id}-name`} className="block text-[0.875rem] font-semibold">
        {t('name')}
        <input id={`${id}-name`} name="name" required maxLength={60} autoComplete="nickname" className={field} />
      </label>
      <label htmlFor={`${id}-body`} className="block text-[0.875rem] font-semibold">
        {t('body')}
        <textarea id={`${id}-body`} name="body" required minLength={3} maxLength={2000} rows={4} className={field} />
      </label>
      {/* Honeypot: off-screen, skipped by keyboard and screen readers. */}
      <div aria-hidden className="absolute -start-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {siteKey && (
        <>
          <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="lazyOnload" />
          <div className="cf-turnstile" data-sitekey={siteKey} data-language={locale} />
        </>
      )}
      <p className="text-[0.8125rem] text-muted">{t('moderationNote')}</p>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={state === 'sending'}
          className="min-h-12 rounded-pill bg-terracotta px-6 text-ui font-semibold text-on-accent transition-[transform,colors] duration-200 hover:bg-terracotta-deep active:scale-[0.97] disabled:opacity-70"
        >
          {state === 'sending' ? t('sending') : t('submit')}
        </button>
        <p role="alert" className="text-[0.875rem] text-danger">
          {message}
        </p>
      </div>
    </form>
  );
}
