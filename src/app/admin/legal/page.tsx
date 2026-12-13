import { getTranslations } from 'next-intl/server';
import { AdminCard, AdminPageHeader, primaryButton } from '@/components/admin/AdminPage';
import { ADMIN_LOCALE } from '@/i18n/config';
import { legalDeps } from '@/services/container';
import { getLegal } from '@/services/settings/legal.service';
import { requireAdmin } from '../_server/require-admin';
import { saveLegalAction } from './actions';

const input = 'mt-1 min-h-12 w-full rounded-2xl border border-edge bg-paper px-3 py-2 font-normal';

export default async function AdminLegalPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireAdmin();
  const [legal, t, { saved, error }] = await Promise.all([
    getLegal(legalDeps()),
    getTranslations({ locale: ADMIN_LOCALE, namespace: 'Admin' }),
    searchParams,
  ]);

  return (
    <div className="mx-auto max-w-content space-y-6">
      <AdminPageHeader title={t('nav.legal')} subtitle={t('legal.hint')} />
      {!legal && <p role="alert" className="rounded-2xl border border-danger bg-paper p-4 text-danger">{t('legal.warning')}</p>}
      <AdminCard title={t('legal.details')}>
        <form action={saveLegalAction} className="space-y-4">
          <label className="block font-semibold">
            {t('legal.name')}
            <input name="name" required dir="auto" defaultValue={legal?.name} maxLength={160} className={input} />
          </label>
          <label className="block font-semibold">
            {t('legal.address')}
            <textarea name="address" required dir="auto" rows={3} defaultValue={legal?.address} maxLength={600} className={input} />
          </label>
          <label className="block font-semibold">
            {t('legal.email')}
            <input name="email" required type="email" dir="ltr" defaultValue={legal?.email} maxLength={254} className={input} />
          </label>
          <label className="block font-semibold">
            {t('legal.taxOffice')}
            <input name="taxOffice" dir="auto" defaultValue={legal?.taxOffice} maxLength={120} className={input} />
          </label>
          <label className="block font-semibold">
            {t('legal.taxNumber')}
            <input name="taxNumber" dir="auto" defaultValue={legal?.taxNumber} maxLength={32} className={input} />
          </label>
          <label className="block font-semibold">
            {t('legal.updated')}
            <input name="updated" type="date" defaultValue={legal?.updated} className={input} />
          </label>
          <button type="submit" className={primaryButton + ' min-h-11'}>{t('common.save')}</button>
          {error ? <p role="alert" className="text-danger">{t('legal.invalid')}</p> :
            saved && <p role="status" className="text-olive">{t('common.saved')}</p>}
        </form>
      </AdminCard>
    </div>
  );
}
