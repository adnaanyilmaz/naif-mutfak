import { getTranslations } from 'next-intl/server';
import { CodeLoginForm } from '@/components/admin/auth/AuthForms';
import { ADMIN_LOCALE } from '@/i18n/config';
import { nextPathSchema } from '@/validators/admin/account';
import { requestCodeAction, verifyCodeAction } from '../actions';

export default async function AdminCodeLoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const next = nextPathSchema.parse(Array.isArray(sp.next) ? sp.next[0] : sp.next);
  const t = await getTranslations({ locale: ADMIN_LOCALE, namespace: 'Admin.login' });
  return (
    <>
      <h1 className="font-display text-[1.5rem] font-extrabold">{t('codeTitle')}</h1>
      <div className="mt-6">
        <CodeLoginForm request={requestCodeAction} verify={verifyCodeAction} next={next} />
      </div>
    </>
  );
}
