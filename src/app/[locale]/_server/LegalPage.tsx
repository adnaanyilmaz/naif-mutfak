import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { LOCALE_META } from '@/i18n/config';
import { routing } from '@/i18n/routing';
import { legalDeps } from '@/services/container';
import { getLegal } from '@/services/settings/legal.service';

const sections = {
  privacy: ['newsletter', 'comments', 'orders', 'security', 'storage', 'video', 'rights'],
  terms: ['product', 'payment', 'delivery'],
  refund: ['request', 'access', 'withdrawal'],
} as const;

type Kind = keyof typeof sections;
export interface LegalPageProps {
  params: Promise<{ locale: string }>;
}

export async function legalMetadata(kind: Kind, params: LegalPageProps['params']): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'Legal' });
  return { title: t(kind) };
}

export async function LegalPage({ kind, params }: LegalPageProps & { kind: Kind }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const [t, legal] = await Promise.all([getTranslations({ locale, namespace: 'Legal' }), getLegal(legalDeps())]);

  return (
    <article className="mx-auto max-w-content space-y-8 px-4 py-12 sm:px-6 md:py-16">
      <h1 className="font-display text-h1 font-extrabold">{t(kind)}</h1>
      {legal && (
        <section className="rounded-card border border-hairline bg-paper p-5 wrap-anywhere">
          <h2 className="font-display text-h3 font-bold">{t(kind === 'privacy' ? 'controller' : 'owner')}</h2>
          <p className="mt-3 font-semibold"><bdi>{legal.name}</bdi></p>
          <p className="whitespace-pre-line"><bdi>{legal.address}</bdi></p>
          <a className="inline-flex min-h-11 items-center text-terracotta-deep underline underline-offset-4" href={`mailto:${legal.email}`} dir="ltr">
            {legal.email}
          </a>
          {legal.taxOffice && <p>{t('taxOffice')} <bdi>{legal.taxOffice}</bdi></p>}
          {legal.taxNumber && <p>{t('taxNumber')} <bdi>{legal.taxNumber}</bdi></p>}
          {legal.updated && (
            <p className="mt-3 text-ui text-muted">
              {t('updated')}{' '}
              <time dateTime={legal.updated}>
                {new Intl.DateTimeFormat(LOCALE_META[locale].intlTag, {
                  dateStyle: 'long', calendar: 'gregory', timeZone: 'UTC', numberingSystem: LOCALE_META[locale].numberingSystem,
                }).format(new Date(legal.updated))}
              </time>
            </p>
          )}
        </section>
      )}
      {sections[kind].map((section) => (
        <section key={section}>
          <h2 className="font-display text-h3 font-bold">{t(`sections.${section}.title`)}</h2>
          <p className="mt-2 text-body text-stone">{t(`sections.${section}.body`)}</p>
        </section>
      ))}
    </article>
  );
}
