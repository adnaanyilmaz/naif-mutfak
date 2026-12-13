import type { Locale } from '@/i18n/config';
import type { OrderMailRepo } from '@/repositories/order-mail';
import { copy, linkEmail, queueEmail, type MailDeps } from '../mail';
import { mintLibraryToken, readLibraryToken } from './delivery.service';
import { toStatusView, type OrderStatusDeps } from './order-status.service';

export interface LibraryMailDeps extends OrderStatusDeps, MailDeps {
  recipients: OrderMailRepo;
}

export async function getLibrary(deps: OrderStatusDeps, token: string, locale: Locale) {
  const link = await readLibraryToken(deps.secret, token, deps.now());
  if (!link) return { state: 'invalid' } as const;
  if (link.expired) return { state: 'expired' } as const;
  const summary = await deps.summaries.find(link.orderId);
  if (!summary || (summary.status !== 'paid' && summary.status !== 'refunded')) return { state: 'invalid' } as const;
  const order = toStatusView(summary, locale);
  if (summary.status === 'refunded') return { state: 'refunded', order } as const;
  return { state: order.downloadsLeft ? 'ready' : 'limit', order } as const;
}

async function orderEmail(deps: LibraryMailDeps, id: string, recovery: boolean) {
  const now = deps.now();
  const recipient = recovery
    ? await deps.recipients.claimRecovery(id, now, new Date(now.getTime() - 5 * 60_000))
    : await deps.recipients.recipient(id);
  if (!recipient?.email) return null;
  const summary = await deps.summaries.find(id);
  if (summary?.status !== 'paid') return null;

  const { locale, email } = recipient;
  const t = copy[locale].Library;
  const labels = copy[locale].Checkout;
  const order = toStatusView(summary, locale);
  const token = await mintLibraryToken(deps.secret, id, now);
  const href = new URL(`/${locale}/library/${token}`, deps.siteUrl).href;
  const lines = recovery ? [t.recoveryIntro, order.productTitle] : [
    t.thanks, order.productTitle, `${labels.total} · ${order.total}`, `${labels.orderRef} · ${id}`,
  ];
  return linkEmail(locale, email, recovery ? t.recoverySubject : t.receiptSubject, [...lines, t.validity], [{ href, label: t.open }]);
}

export function queueReceipt(deps: LibraryMailDeps, orderId: string) {
  // Stay within waitUntil's lifetime. Re-read the entitlement before each send.
  deps.defer((async () => {
    for (const delay of [0, 250, 1000]) {
      if (delay) await new Promise(resolve => setTimeout(resolve, delay));
      try {
        const message = await orderEmail(deps, orderId, false);
        if (!message || await deps.sendMail(message.mail)) return;
      } catch {
        // Binding exceptions may contain the recipient or the signed URL.
      }
    }
    console.error('Transactional email failed');
  })());
}

/** Return immediately and identically, including for forged, fresh and throttled requests. */
export function requestLibraryLink(deps: LibraryMailDeps, token: string) {
  queueEmail(deps, async () => {
    const link = await readLibraryToken(deps.secret, token, deps.now());
    return link?.expired ? orderEmail(deps, link.orderId, true) : null;
  });
}
