import { getTranslations } from 'next-intl/server';
import { AdminCard, AdminPageHeader, primaryButton } from '@/components/admin/AdminPage';
import { AuthorPhotoField } from '@/components/admin/AuthorPhotoField';
import { ADMIN_LOCALE, LOCALE_META } from '@/i18n/config';
import { authorDeps, contentDeps } from '@/services/container';
import { mediaUrl } from '@/services/media/image-url';
import { getAuthor } from '@/services/settings/author.service';
import { requireAdmin } from '../_server/require-admin';
import { saveAuthorAction } from './actions';

const input = 'mt-1 w-full rounded-card border border-hairline bg-paper px-3 py-2';

export default async function AdminAuthorPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  await requireAdmin();
  const [author, t, { saved, error }] = await Promise.all([
    getAuthor(authorDeps()),
    getTranslations({ locale: ADMIN_LOCALE, namespace: 'Admin' }),
    searchParams,
  ]);
  const photoUrl = author.photoKey ? mediaUrl(contentDeps().mediaBaseUrl, author.photoKey) : null;

  return (
    <div className="mx-auto max-w-wide space-y-6">
      <AdminPageHeader title={t('author.title')} subtitle={t('author.subtitle')} />
      <AdminCard title={t('author.photo')} hint={t('author.photoHint')}>
        <AuthorPhotoField initialUrl={photoUrl} />
      </AdminCard>
      <AdminCard title={t('author.details')} hint={t('author.detailsHint')}>
        <form key={JSON.stringify(author)} action={saveAuthorAction} className="space-y-4">
          <label className="block text-[0.875rem] font-semibold">
            {t('author.name')}
            <input name="name" defaultValue={author.name} maxLength={80} className={input} />
          </label>
          {(['tr', 'en', 'ar'] as const).map((l) => (
            <label key={l} className="block text-[0.875rem] font-semibold">
              {t('author.bio', { locale: t(`locales.${l}`) })}
              <textarea name={`bio_${l}`} defaultValue={author.bio[l]} maxLength={600} rows={3} dir={LOCALE_META[l].dir} lang={l} className={input} />
            </label>
          ))}
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={primaryButton}>
              {t('common.save')}
            </button>
            <p role="status" className="text-[0.875rem]">
              {saved ? <span className="text-olive">{t('common.saved')}</span> : null}
              {error ? <span className="text-danger">{t('author.invalid')}</span> : null}
            </p>
          </div>
        </form>
      </AdminCard>
    </div>
  );
}
