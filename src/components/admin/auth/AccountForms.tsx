'use client';

import { useTranslations } from 'next-intl';
import { useActionState, useId } from 'react';
import type { AccountFormState } from '@/app/admin/hesabim/actions';
import { primaryButton } from '../AdminPage';

type Action = (state: AccountFormState, fd: FormData) => Promise<AccountFormState>;

const input = 'mt-1 w-full rounded-card border border-hairline bg-paper px-3 py-2';

function Field({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <label htmlFor={id} className="block text-[0.875rem] font-semibold">
      {label}
      <input id={id} className={input} {...props} />
    </label>
  );
}

export function ChangePasswordForm({ action }: { action: Action }) {
  const t = useTranslations('Admin.account');
  const [state, run, pending] = useActionState(action, { status: 'idle' });
  return (
    <form action={run} className="max-w-md space-y-4">
      <Field label={t('current')} name="current" type="password" autoComplete="current-password" required />
      <Field label={t('newPassword')} name="password" type="password" autoComplete="new-password" minLength={12} required />
      <Field label={t('confirm')} name="confirm" type="password" autoComplete="new-password" minLength={12} required />
      <p className="text-[0.8125rem] text-muted">{t('passwordRule')}</p>
      <p role="alert" className="min-h-5 text-[0.875rem] text-danger">
        {state.error ? t(`errors.${state.error}`) : ''}
      </p>
      <button type="submit" disabled={pending} className={primaryButton}>
        {t('savePassword')}
      </button>
    </form>
  );
}

export function AddAdminForm({ action }: { action: Action }) {
  const t = useTranslations('Admin.admins');
  const [state, run, pending] = useActionState(action, { status: 'idle' });
  return (
    <form action={run} className="flex flex-wrap items-end gap-3">
      <div className="min-w-64 flex-1">
        <Field label={t('email')} name="email" type="email" required dir="ltr" />
      </div>
      <button type="submit" disabled={pending} className={primaryButton}>
        {t('add')}
      </button>
      <p role="status" className="w-full text-[0.875rem]">
        {state.status === 'done' ? <span className="text-olive">{state.mailed ? t('added') : t('addedNoMail')}</span> : null}
        {state.error ? <span className="text-danger">{t(`errors.${state.error}`)}</span> : null}
      </p>
    </form>
  );
}
