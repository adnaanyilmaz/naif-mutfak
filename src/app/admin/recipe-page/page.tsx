import { getTranslations } from 'next-intl/server';
import { AdminCard, AdminPageHeader, primaryButton } from '@/components/admin/AdminPage';
import { ADMIN_LOCALE } from '@/i18n/config';
import { recipePageDeps } from '@/services/container';
import { getRecipePageSettings } from '@/services/settings/recipe-page.service';
import { RECIPE_PAGE_SECTIONS } from '@/validators/settings';
import { requireAdmin } from '../_server/require-admin';
import { saveRecipePageAction } from './actions';

export default async function AdminRecipePageSettings({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin();
  const [settings, t, items, { saved }] = await Promise.all([
    getRecipePageSettings(recipePageDeps()),
    getTranslations({ locale: ADMIN_LOCALE, namespace: 'Admin' }),
    getTranslations({ locale: ADMIN_LOCALE, namespace: 'Admin.recipePage.items' }),
    searchParams,
  ]);

  return (
    <div className="mx-auto max-w-wide space-y-6">
      <AdminPageHeader title={t('recipePage.title')} subtitle={t('recipePage.subtitle')} />
      <AdminCard title={t('recipePage.sections')} hint={t('recipePage.hint')}>
        {/* Plain form keyed on the stored values so the checkboxes reflect them after saving. */}
        <form key={JSON.stringify(settings)} action={saveRecipePageAction} className="space-y-2">
          {RECIPE_PAGE_SECTIONS.map((k) => (
            <label key={k} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl px-2 py-2 hover:bg-linen">
              <input type="checkbox" name={k} defaultChecked={settings[k]} className="mt-1 size-5 shrink-0 accent-terracotta" />
              <span>
                <span className="block font-semibold">{items(`${k}.label`)}</span>
                <span className="block text-[0.8125rem] text-muted">{items(`${k}.hint`)}</span>
              </span>
            </label>
          ))}
          <div className="flex flex-wrap items-center gap-3 pt-3">
            <button type="submit" className={primaryButton}>
              {t('common.save')}
            </button>
            <p role="status" className="text-[0.875rem] text-olive">
              {saved ? t('common.saved') : ''}
            </p>
          </div>
        </form>
      </AdminCard>
    </div>
  );
}
