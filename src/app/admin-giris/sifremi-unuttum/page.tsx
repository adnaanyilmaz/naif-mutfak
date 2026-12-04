import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ResetRequestForm } from '@/components/admin/auth/AuthForms';
import { ADMIN_LOCALE } from '@/i18n/config';
import { requestResetAction } from '../actions';

export default async function AdminForgotPasswordPage() {
  const t = await getTranslations({ locale: ADMIN_LOCALE, namespace: 'Admin.login' });
  return (
    <>
      <h1 className="font-display text-[1.5rem] font-extrabold">{t('resetTitle')}</h1>
      <div className="mt-6">
        <ResetRequestForm action={requestResetAction} />
      </div>
      <p className="mt-6 text-[0.875rem]">
        <Link href="/admin-giris" className="font-medium text-terracotta underline-offset-4 hover:underline">
          {t('backToSignIn')}
        </Link>
      </p>
    </>
  );
}
