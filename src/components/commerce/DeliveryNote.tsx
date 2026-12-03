import { getTranslations } from 'next-intl/server';

/** Hours the emailed library link stays valid (payments.md › PDF Delivery, `lib` token TTL). */
const LIBRARY_LINK_HOURS = 72;

/** "PDF is emailed after payment" note, always placed right under the buy button (DESIGN.md › E-book Sale Block). */
export async function DeliveryNote({ className = '' }: { className?: string }) {
  const t = await getTranslations('Ebooks');
  return (
    <p className={`flex items-start gap-2 rounded-2xl bg-olive-tint px-4 py-3 text-[0.875rem] leading-normal text-charcoal ${className}`}>
      <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} className="mt-0.5 size-4 shrink-0 text-olive">
        <path d="M4 10.5 8 14.5 16 6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {t('deliveryNote', { hours: LIBRARY_LINK_HOURS })}
    </p>
  );
}
