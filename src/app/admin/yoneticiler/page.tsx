import { getFormatter, getTranslations } from 'next-intl/server';
import { AdminCard, AdminPageHeader } from '@/components/admin/AdminPage';
import { AddAdminForm } from '@/components/admin/auth/AccountForms';
import { ADMIN_LOCALE } from '@/i18n/config';
import { accountDeps } from '@/services/container';
import { listAdmins } from '@/services/admin/account.service';
import { requireAdmin } from '../_server/require-admin';
import { addAdminAction, removeAdminAction } from '../hesabim/actions';

export default async function AdminAdminsPage() {
  const admin = await requireAdmin();
  const [t, format, admins] = await Promise.all([
    getTranslations({ locale: ADMIN_LOCALE, namespace: 'Admin.admins' }),
    getFormatter({ locale: ADMIN_LOCALE }),
    listAdmins(accountDeps()),
  ]);
  const isOwner = admin.role === 'owner';

  return (
    <div className="mx-auto max-w-wide space-y-6">
      <AdminPageHeader title={t('title')} subtitle={t('subtitle')} />
      {isOwner && (
        <AdminCard title={t('addTitle')} hint={t('addHint')}>
          <AddAdminForm action={addAdminAction} />
        </AdminCard>
      )}
      <AdminCard title={t('listTitle')}>
        <ul className="divide-y divide-hairline">
          {admins.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <span className="min-w-0 flex-1 truncate font-medium" dir="ltr">
                {a.email}
              </span>
              <span className={`rounded-pill px-2.5 py-0.5 text-[0.75rem] font-semibold ${a.role === 'owner' ? 'bg-terracotta-tint text-terracotta-deep' : 'bg-linen text-stone'}`}>
                {t(`roles.${a.role}`)}
              </span>
              <span className="text-[0.8125rem] text-muted">
                {a.lastLoginAt ? t('lastLogin', { date: format.dateTime(a.lastLoginAt, { dateStyle: 'medium', timeStyle: 'short' }) }) : t('neverLoggedIn')}
              </span>
              {isOwner && a.role !== 'owner' && (
                <form action={removeAdminAction}>
                  <input type="hidden" name="id" value={a.id} />
                  <button type="submit" className="inline-flex min-h-10 items-center rounded-pill border border-hairline px-3 text-[0.875rem] font-semibold text-danger hover:bg-linen">
                    {t('remove')}
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </AdminCard>
    </div>
  );
}
