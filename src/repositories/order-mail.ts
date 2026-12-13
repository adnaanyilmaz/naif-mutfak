import { and, eq, isNull, isNotNull, lt, lte, or } from 'drizzle-orm';
import { orders } from '@/db/schema';
import type { Db } from '@/lib/cloudflare/db';
import type { Locale } from '@/i18n/config';

interface Recipient {
  email: string | null;
  locale: Locale;
}

export interface OrderMailRepo {
  recipient(id: string): Promise<Recipient | null>;
  claimRecovery(id: string, now: Date, cutoff: Date): Promise<Recipient | null>;
}

/** Keep email out of the public order summary and always source it from the committed order. */
export function createOrderMailRepo(db: Db): OrderMailRepo {
  const columns = { email: orders.email, locale: orders.customerLocale };
  const paid = (id: string) => and(eq(orders.id, id), eq(orders.status, 'paid'), isNull(orders.reviewReason), isNotNull(orders.email));
  return {
    async recipient(id) {
      const [row] = await db.select(columns).from(orders).where(paid(id)).limit(1);
      return row ?? null;
    },
    async claimRecovery(id, now, cutoff) {
      const [row] = await db.update(orders).set({ libraryRequestedAt: now }).where(and(
        paid(id), lt(orders.downloadCount, orders.maxDownloads),
        or(isNull(orders.libraryRequestedAt), lte(orders.libraryRequestedAt, cutoff)),
      )).returning(columns);
      return row ?? null;
    },
  };
}
