import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { EbookView } from '@/services/catalog/catalog.service';
import type { EbookCalloutVariant } from '@/services/content/markdown';
import { BuyButton } from './BuyButton';
import { LegalLinks } from '@/components/layout/LegalLinks';
import { DeliveryNote } from './DeliveryNote';
import { EbookCover } from './EbookCover';
import { PaymentMethods } from './PaymentMethods';

interface EbookCalloutProps {
  ebook: EbookView;
  variant: EbookCalloutVariant;
  /** Overrides the default "E-book" label (home page uses a section eyebrow). */
  eyebrow?: string;
}

export async function EbookCallout({ ebook, variant, eyebrow }: EbookCalloutProps) {
  const t = await getTranslations('Ebooks');
  const href = `/ebooks/${ebook.slug}`;
  const data = { 'data-ebook-callout': ebook.slug, 'data-placement': variant };
  const label = eyebrow ?? t('eyebrow');

  if (variant === 'inline') {
    return (
      <p {...data} className="my-8 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-terracotta-tint px-4 py-3 text-ui">
        <span className="font-semibold text-terracotta-deep">{label}</span>
        <Link href={href} className="font-semibold underline decoration-1 underline-offset-4 hover:text-terracotta-deep">
          {ebook.title}
        </Link>
        <span className="text-stone tabular-nums">{ebook.price.formatted}</span>
      </p>
    );
  }

  const fallback = ebook.isFallbackEdition && (
    <span className="ms-2 rounded-pill bg-linen px-2 py-0.5 text-[0.75rem] font-medium text-stone normal-case">{t('fallbackEdition')}</span>
  );

  if (variant === 'compact') {
    return (
      <aside
        {...data}
        aria-label={t('calloutLabel', { title: ebook.title })}
        className="my-10 flex flex-wrap items-center gap-4 rounded-card border border-hairline bg-paper p-4 shadow-card print:hidden"
      >
        <Link href={href} tabIndex={-1} aria-hidden>
          <EbookCover ebook={ebook} size="sm" />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-[0.75rem] font-semibold text-terracotta-deep">{label}</p>
          <h3 className="mt-0.5 truncate font-display text-ui font-bold">
            <Link href={href} className="hover:text-terracotta-deep">
              {ebook.title}
            </Link>
          </h3>
          <p className="mt-0.5 text-ui font-semibold tabular-nums">{ebook.price.formatted}</p>
        </div>
        <BuyButton variantId={ebook.variantId} productTitle={ebook.title} placement="callout" size="sm" />
        <div className="basis-full"><LegalLinks showEbooks /></div>
      </aside>
    );
  }

  // Full: e-book sale block (DESIGN.md › E-book Sale Block) — cover, price, "Satın Al", delivery note.
  return (
    <aside
      {...data}
      data-reveal
      aria-label={t('calloutLabel', { title: ebook.title })}
      className="relative my-12 overflow-hidden rounded-[2rem] border border-hairline bg-paper shadow-card print:hidden"
    >
      <div aria-hidden className="pointer-events-none absolute -top-24 -start-24 size-80 rounded-full bg-brand opacity-20 blur-3xl" />
      <div className="relative grid items-center gap-6 p-5 sm:p-8 md:grid-cols-[15rem_1fr] md:gap-10 md:p-10">
        <Link href={href} tabIndex={-1} aria-hidden className="w-full max-w-[12.5rem] justify-self-center overflow-hidden rounded-lg shadow-lift md:max-w-none">
          <EbookCover ebook={ebook} size="fill" />
        </Link>
        <div className="min-w-0">
          <p className="text-eyebrow font-semibold text-terracotta-deep uppercase arabic:normal-case">
            {label}
            {fallback}
          </p>
          <h3 className="mt-3 font-display text-h2 font-extrabold">
            <Link href={href} className="hover:text-terracotta-deep">
              {ebook.title}
            </Link>
          </h3>
          {ebook.subtitle && <p className="mt-3 max-w-xl text-dek text-stone">{ebook.subtitle}</p>}
          <p className="mt-3 text-ui text-muted">
            {ebook.pageCount !== null && <>{t('pages', { count: ebook.pageCount })} · </>}
            {t('format')}
          </p>
          <p className="mt-6 font-display text-[2rem] leading-none font-extrabold tabular-nums">{ebook.price.formatted}</p>
          <p className="mt-2 text-[0.8125rem] text-muted">{t('priceNote')}</p>
          <div className="mt-5">
            <BuyButton variantId={ebook.variantId} productTitle={ebook.title} placement="callout" fullWidth />
          </div>
          <DeliveryNote className="mt-3" />
          <LegalLinks showEbooks />
          <div className="mt-5">
            <PaymentMethods />
          </div>
        </div>
      </div>
    </aside>
  );
}
