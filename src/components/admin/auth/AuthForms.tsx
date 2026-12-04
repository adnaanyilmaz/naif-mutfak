'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useActionState, useId } from 'react';
import type { FormState } from '@/app/admin-giris/actions';

type Action = (state: FormState, fd: FormData) => Promise<FormState>;

const input = 'mt-1 min-h-12 w-full rounded-2xl border border-hairline bg-paper px-4 text-ui outline-none focus-visible:border-terracotta';
const submit =
  'inline-flex min-h-12 w-full items-center justify-center rounded-pill bg-charcoal px-6 font-semibold text-white transition-[transform,colors] duration-200 hover:bg-terracotta active:scale-[0.98] disabled:opacity-60';
const link = 'font-medium text-terracotta underline-offset-4 hover:underline';

function ErrorLine({ state }: { state: FormState }) {
  const t = useTranslations('Admin.login.errors');
  return (
    <p role="alert" className="min-h-5 text-[0.875rem] text-danger">
      {state.error ? t(state.error) : ''}
    </p>
  );
}

function Field({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <label htmlFor={id} className="block text-[0.875rem] font-semibold">
      {label}
      <input id={id} className={input} {...props} />
    </label>
  );
}

export function PasswordLoginForm({ action, next }: { action: Action; next: string }) {
  const t = useTranslations('Admin.login');
  const [state, run, pending] = useActionState(action, { status: 'idle' });
  return (
    <form action={run} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <Field label={t('email')} name="email" type="email" autoComplete="username" required dir="ltr" defaultValue={state.email ?? ''} key={state.email ?? ''} />
      <Field label={t('password')} name="password" type="password" autoComplete="current-password" required />
      <ErrorLine state={state} />
      <button type="submit" disabled={pending} className={submit}>
        {pending ? t('wait') : t('signIn')}
      </button>
      <p className="flex flex-wrap justify-between gap-2 text-[0.875rem]">
        <Link href={`/admin-giris/kod?next=${encodeURIComponent(next)}`} className={link}>
          {t('useCode')}
        </Link>
        <Link href="/admin-giris/sifremi-unuttum" className={link}>
          {t('forgot')}
        </Link>
      </p>
    </form>
  );
}

export function CodeLoginForm({ request, verify, next }: { request: Action; verify: Action; next: string }) {
  const t = useTranslations('Admin.login');
  const [asked, ask, asking] = useActionState(request, { status: 'idle' });
  const [checked, check, checking] = useActionState(verify, { status: 'idle' });
  const step = checked.status === 'code' ? checked : asked;

  if (step.status !== 'code') {
    return (
      <form action={ask} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <p className="text-[0.875rem] text-stone">{t('codeIntro')}</p>
        <Field label={t('email')} name="email" type="email" autoComplete="username" required dir="ltr" defaultValue={asked.email ?? ''} key={asked.email ?? ''} />
        <ErrorLine state={asked} />
        <button type="submit" disabled={asking} className={submit}>
          {asking ? t('wait') : t('sendCode')}
        </button>
        <p className="text-[0.875rem]">
          <Link href={`/admin-giris?next=${encodeURIComponent(next)}`} className={link}>
            {t('usePassword')}
          </Link>
        </p>
      </form>
    );
  }

  return (
    <form action={check} className="space-y-4">
      <input type="hidden" name="email" value={step.email ?? ''} />
      <input type="hidden" name="next" value={step.next ?? next} />
      <p role="status" className="text-[0.875rem] text-stone">
        {t('codeSent')}
      </p>
      <Field label={t('code')} name="code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required dir="ltr" />
      <ErrorLine state={checked} />
      <button type="submit" disabled={checking} className={submit}>
        {checking ? t('wait') : t('signIn')}
      </button>
      <p className="text-[0.8125rem] text-muted">{t('codeHelp')}</p>
    </form>
  );
}

export function ResetRequestForm({ action }: { action: Action }) {
  const t = useTranslations('Admin.login');
  const [state, run, pending] = useActionState(action, { status: 'idle' });
  if (state.status === 'sent') {
    return (
      <p role="status" className="rounded-2xl bg-olive-tint p-4 text-olive">
        {t('resetSent')}
      </p>
    );
  }
  return (
    <form action={run} className="space-y-4">
      <p className="text-[0.875rem] text-stone">{t('resetIntro')}</p>
      <Field label={t('email')} name="email" type="email" autoComplete="username" required dir="ltr" defaultValue={state.email ?? ''} key={state.email ?? ''} />
      <ErrorLine state={state} />
      <button type="submit" disabled={pending} className={submit}>
        {pending ? t('wait') : t('sendReset')}
      </button>
    </form>
  );
}

export function NewPasswordForm({ action, token }: { action: Action; token: string }) {
  const t = useTranslations('Admin.login');
  const [state, run, pending] = useActionState(action, { status: 'idle' });
  return (
    <form action={run} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <Field label={t('newPassword')} name="password" type="password" autoComplete="new-password" minLength={12} required />
      <Field label={t('confirmPassword')} name="confirm" type="password" autoComplete="new-password" minLength={12} required />
      <p className="text-[0.8125rem] text-muted">{t('passwordRule')}</p>
      <ErrorLine state={state} />
      <button type="submit" disabled={pending} className={submit}>
        {pending ? t('wait') : t('savePassword')}
      </button>
    </form>
  );
}
