import { useTranslations } from 'next-intl';
import type { OrderView } from '@/validators/order-status-response';

export function OrderSummary({ order }: { order: Exclude<OrderView, { state: 'no_order' }> }) {
  const t = useTranslations('Checkout');
  return (
    <aside className="h-fit rounded-[1.5rem] border border-hairline bg-paper p-5 shadow-card">
      <h2 className="font-display text-[1.0625rem] font-bold">{t('summary')}</h2>
      <dl className="mt-4 space-y-3 text-[0.9375rem]">
        <div>
          <dt className="text-[0.75rem] text-muted">{t('product')}</dt>
          <dd className="font-semibold">{order.productTitle}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">{t('edition')}</dt>
          <dd className="font-semibold uppercase">{order.edition}</dd>
        </div>
        <div className="flex justify-between gap-4 border-t border-hairline pt-3">
          <dt className="text-muted">{t('total')}</dt>
          <dd className="font-display text-[1.25rem] font-extrabold tabular-nums">{order.total}</dd>
        </div>
        <div className="flex justify-between gap-4 text-[0.75rem]">
          <dt className="text-muted">{t('orderRef')}</dt>
          <dd className="font-mono text-stone" dir="ltr">
            {order.orderRef.slice(0, 8).toUpperCase()}
          </dd>
        </div>
      </dl>
    </aside>
  );
}
