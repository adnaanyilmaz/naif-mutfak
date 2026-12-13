import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { LinkAction } from '@/components/LinkAction';
import { newsletterLinkDeps } from '@/services/container';
import { checkNewsletterLink } from '@/services/newsletter/links.service';
import { localeSchema } from '@/validators/content';
import { submitNewsletter } from './actions';

export interface NewsletterProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string | string[] }>;
}

export async function NewsletterPage({ params, searchParams, action }: NewsletterProps & { action: 'confirm' | 'unsubscribe' }) {
  const locale = localeSchema.safeParse((await params).locale);
  if (!locale.success) notFound();
  setRequestLocale(locale.data);
  const t = await getTranslations('NewsletterLinks');
  const { token } = await searchParams;
  const valid = await checkNewsletterLink(newsletterLinkDeps(), { action, token });
  return (
    <section className="mx-auto max-w-xl px-5 py-16 text-center">
      <h1 className="font-display text-h2 font-extrabold">{t(`${action}Title`)}</h1>
      {valid ? (
        <LinkAction
          submit={submitNewsletter.bind(null, { action, token })}
          body={t(`${action}Body`)}
          label={t(action)}
          success={t(action === 'confirm' ? 'confirmed' : 'unsubscribed')}
          invalid={t('invalid')}
        />
      ) : <p className="mt-5 text-dek text-stone">{t('invalid')}</p>}
    </section>
  );
}
