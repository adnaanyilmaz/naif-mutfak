'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useId, useState, type FormEvent } from 'react';
import { Link, usePathname } from '@/i18n/navigation';

type Source = 'footer' | 'recipe_card' | 'ebook_callout' | 'popup';
type State = 'idle' | 'submitting' | 'success' | 'error' | 'invalid' | 'rateLimited';

export function NewsletterForm({ source }: { source: Source }) {
  const t = useTranslations('Newsletter');
  const legal = useTranslations('Legal');
  const locale = useLocale();
  const pathname = usePathname();
  const id = useId();
  const [state, setState] = useState<State>('idle');

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = new FormData(e.currentTarget).get('email');
    if (typeof email !== 'string' || !e.currentTarget.checkValidity()) {
      setState('invalid');
      return;
    }
    setState('submitting');
    try {
      const res = await fetch('/api/subscribers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, locale, source, consent: true, referrerPath: /^\/(library|newsletter)\//.test(pathname) ? null : `/${locale}${pathname === '/' ? '' : pathname}` }),
      });
      setState(res.ok ? 'success' : res.status === 429 ? 'rateLimited' : res.status === 400 ? 'invalid' : 'error');
    } catch {
      setState('error');
    }
  }

  if (state === 'success') {
    return (
      <p role="status" className="rounded-2xl bg-paper px-5 py-4 text-ui font-medium text-olive shadow-card">
        {t('success')}
      </p>
    );
  }

  const message = state === 'error' || state === 'invalid' || state === 'rateLimited' ? t(state) : '';
  return (
    <form onSubmit={onSubmit} noValidate className="w-full max-w-md" data-source={source}>
      <label htmlFor={`${id}-email`} className="sr-only">
        {t('emailLabel')}
      </label>
      <div className="flex flex-col gap-2 rounded-[1.25rem] bg-paper p-2 shadow-card sm:flex-row sm:rounded-pill">
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          required
          autoComplete="email"
          maxLength={254}
          placeholder={t('placeholder')}
          aria-invalid={state === 'invalid'}
          aria-describedby={`${id}-consent ${id}-msg`}
          dir="ltr"
          className="min-h-12 flex-1 rounded-pill bg-transparent px-4 text-ui text-start outline-none placeholder:text-muted"
        />
        <button
          type="submit"
          disabled={state === 'submitting'}
          className="min-h-12 rounded-pill bg-terracotta px-6 text-ui font-semibold text-on-accent transition-colors duration-200 ease-editorial hover:bg-terracotta-deep disabled:opacity-70"
        >
          {state === 'submitting' ? t('submitting') : t('submit')}
        </button>
      </div>
      <p id={`${id}-consent`} className="mt-3 px-2 text-[0.8125rem] text-stone">
        {t('consent')}{' '}
        <Link href="/privacy" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          {legal('privacyLink')}
        </Link>
      </p>
      <p id={`${id}-msg`} role="alert" className="mt-1 px-2 text-[0.8125rem] text-danger">
        {message}
      </p>
    </form>
  );
}
