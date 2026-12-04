import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { PasswordLoginForm } from '@/components/admin/auth/AuthForms';
import { ADMIN_LOCALE } from '@/i18n/config';
import { nextPathSchema } from '@/validators/admin/account';
import { getAdminOrNull } from '../admin/_server/require-admin';
import { passwordLoginAction } from './actions';

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const next = nextPathSchema.parse(Array.isArray(sp.next) ? sp.next[0] : sp.next);
  if (await getAdminOrNull()) redirect(next);
  const t = await getTranslations({ locale: ADMIN_LOCALE, namespace: 'Admin.login' });
  return (
    <>
      <h1 className="font-display text-[1.5rem] font-extrabold">{t('title')}</h1>
      {sp.sifre === 'yenilendi' && (
        <p role="status" className="mt-4 rounded-2xl bg-olive-tint p-3 text-[0.875rem] text-olive">
          {t('passwordChanged')}
        </p>
      )}
      <div className="mt-6">
        <PasswordLoginForm action={passwordLoginAction} next={next} />
      </div>
    </>
  );
}
