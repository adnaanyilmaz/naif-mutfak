import { getTranslations } from 'next-intl/server';
import { ADMIN_LOCALE } from '@/i18n/config';
import { AdminCard, primaryButton } from './AdminPage';

interface EbookStoreSwitchProps {
  open: boolean;
  action: (formData: FormData) => Promise<void>;
}

/** Site-wide e-book on/off switch. A plain form: works without client JavaScript. */
export async function EbookStoreSwitch({ open, action }: EbookStoreSwitchProps) {
  const t = await getTranslations({ locale: ADMIN_LOCALE, namespace: 'Admin' });
  return (
    <AdminCard title={t('store.title')} hint={t(open ? 'store.openHint' : 'store.closedHint')}>
      <form action={action} className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-semibold">
          <span aria-hidden className={`size-2.5 rounded-full ${open ? 'bg-olive' : 'bg-muted'}`} />
          {t(open ? 'store.open' : 'store.closed')}
        </p>
        <input type="hidden" name="ebooksEnabled" value={String(!open)} />
        <button type="submit" className={primaryButton}>
          {t(open ? 'store.deactivate' : 'store.activate')}
        </button>
      </form>
    </AdminCard>
  );
}
