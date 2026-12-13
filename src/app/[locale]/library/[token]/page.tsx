import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { LinkAction } from '@/components/LinkAction';
import { LibraryDownload } from '@/components/commerce/LibraryDownload';
import { OrderSummary } from '@/components/commerce/OrderSummary';
import { orderStatusDeps } from '@/services/container';
import { getLibrary } from '@/services/payments/library.service';
import { downloadTokenParamSchema } from '@/validators/api';
import { localeSchema } from '@/validators/content';
import { recoverLibrary } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false, follow: false }, referrer: 'no-referrer' } as const;

export default async function LibraryPage({ params }: { params: Promise<{ locale: string; token: string }> }) {
  const values = await params;
  const locale = localeSchema.safeParse(values.locale);
  if (!locale.success) notFound();
  setRequestLocale(locale.data);
  const t = await getTranslations('Library');
  const checkout = await getTranslations('Checkout');
  const token = downloadTokenParamSchema.safeParse(values.token).data ?? '';
  const view = await getLibrary(orderStatusDeps(), token, locale.data);

  return (
    <section className="mx-auto grid max-w-wide gap-8 px-5 py-16 md:grid-cols-[1fr_20rem]">
      <div>
        <h1 className="font-display text-h2 font-extrabold">{t('title')}</h1>
        {view.state === 'expired' ? (
          <LinkAction submit={recoverLibrary.bind(null, token)} body={t('expired')} label={t('request')} success={t('sent')} invalid={t('invalid')} />
        ) : (
          <p className="mt-4 text-dek text-stone">{view.state === 'refunded' ? checkout('refundedBody') : t(view.state)}</p>
        )}
        {view.state === 'ready' && <LibraryDownload token={token} remaining={view.order.downloadsLeft} />}
      </div>
      {view.order && <OrderSummary order={view.order} />}
    </section>
  );
}
