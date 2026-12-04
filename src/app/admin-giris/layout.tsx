import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { Logo } from '@/components/layout/Logo';
import { ADMIN_LOCALE, LOCALE_META } from '@/i18n/config';
import { fontVariables } from '../fonts';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: ADMIN_LOCALE, namespace: 'Admin.login' });
  // No referrer: the reset page carries a one-time token in its URL.
  return { title: t('metaTitle'), robots: { index: false, follow: false }, referrer: 'no-referrer' };
}

export default async function AdminLoginLayout({ children }: { children: ReactNode }) {
  const messages = await getMessages({ locale: ADMIN_LOCALE });
  return (
    <html lang={ADMIN_LOCALE} dir={LOCALE_META[ADMIN_LOCALE].dir} data-script="latin" className={fontVariables}>
      <body className="min-h-dvh bg-linen font-sans text-ui text-charcoal">
        <NextIntlClientProvider locale={ADMIN_LOCALE} messages={messages}>
          <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
            <div className="mb-6 flex justify-center">
              <Logo size={44} />
            </div>
            <div className="rounded-[1.5rem] border border-hairline bg-white p-6 shadow-card sm:p-8">{children}</div>
          </main>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
