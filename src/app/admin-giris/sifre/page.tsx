import { getTranslations } from 'next-intl/server';
import { NewPasswordForm } from '@/components/admin/auth/AuthForms';
import { ADMIN_LOCALE } from '@/i18n/config';
import { resetPasswordAction } from '../actions';

export default async function AdminNewPasswordPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const token = typeof sp.token === 'string' ? sp.token.slice(0, 200) : '';
  const t = await getTranslations({ locale: ADMIN_LOCALE, namespace: 'Admin.login' });
  return (
    <>
      <h1 className="font-display text-[1.5rem] font-extrabold">{t('newPasswordTitle')}</h1>
      <div className="mt-6">
        <NewPasswordForm action={resetPasswordAction} token={token} />
      </div>
    </>
  );
}
