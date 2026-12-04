import { getTranslations } from 'next-intl/server';
import { AdminCard, AdminPageHeader } from '@/components/admin/AdminPage';
import { ChangePasswordForm } from '@/components/admin/auth/AccountForms';
import { ADMIN_LOCALE } from '@/i18n/config';
import { requireAdmin } from '../_server/require-admin';
import { changePasswordAction, signOutEverywhereAction } from './actions';

export default async function AdminAccountPage() {
  const admin = await requireAdmin();
  const t = await getTranslations({ locale: ADMIN_LOCALE, namespace: 'Admin.account' });

  return (
    <div className="mx-auto max-w-wide space-y-6">
      <AdminPageHeader title={t('title')} subtitle={admin.email} />
      {admin.role === 'owner' ? (
        <AdminCard title={t('passwordTitle')} hint={t('passwordHint')}>
          <ChangePasswordForm action={changePasswordAction} />
        </AdminCard>
      ) : (
        <AdminCard title={t('codeTitle')}>
          <p className="text-stone">{t('codeBody')}</p>
        </AdminCard>
      )}
      <AdminCard title={t('sessionsTitle')} hint={t('sessionsHint')}>
        <form action={signOutEverywhereAction}>
          <button type="submit" className="inline-flex min-h-10 items-center rounded-pill border border-hairline px-4 font-semibold text-danger hover:bg-linen">
            {t('signOutEverywhere')}
          </button>
        </form>
      </AdminCard>
    </div>
  );
}
