import { and, eq, gt, inArray, lte, ne, or, sql } from 'drizzle-orm';
import { subscribers } from '@/db/schema';
import type { Db } from '@/lib/cloudflare/db';
import type { Locale, Utm } from '@/validators/content';

export type SubscriberSource = 'footer' | 'recipe_card' | 'ebook_callout' | 'popup' | 'checkout';
export type SubscriberStatus = 'pending' | 'active' | 'unsubscribed' | 'bounced';

export interface SubscriberRecord {
  id: string;
  status: SubscriberStatus;
}

export interface NewSubscriber {
  id: string;
  /** Normalized: trimmed + lowercased. */
  email: string;
  locale: Locale;
  source: SubscriberSource;
  confirmTokenHash: string;
  unsubscribeTokenHash: string;
  referrerPath: string | null;
  utm: Utm | null;
  consentAt: Date;
}

export interface SubscribersRepo {
  findByEmail(email: string): Promise<SubscriberRecord | null>;
  savePending(values: NewSubscriber, resendBefore: Date): Promise<boolean>;
  setUnsubscribeHash(id: string, hash: string): Promise<void>;
  canConfirm(hash: string, after: Date): Promise<boolean>;
  confirm(hash: string, after: Date, now: Date): Promise<boolean>;
  canUnsubscribe(hash: string): Promise<boolean>;
  unsubscribe(hash: string, now: Date): Promise<boolean>;
}

export function createSubscribersRepo(db: Db): SubscribersRepo {
  const confirmable = (hash: string, after: Date) => and(
    eq(subscribers.confirmTokenHash, hash), eq(subscribers.status, 'pending'),
    ne(subscribers.source, 'checkout'), gt(subscribers.consentAt, after),
  );
  const removable = (hash: string) => and(
    eq(subscribers.unsubscribeTokenHash, hash), inArray(subscribers.status, ['pending', 'active', 'unsubscribed']),
  );
  const id = { id: subscribers.id };

  return {
    async findByEmail(email) {
      const [row] = await db.select({ ...id, status: subscribers.status }).from(subscribers)
        .where(eq(subscribers.email, email)).limit(1);
      return row ?? null;
    },

    async savePending({ utm, id: subscriberId, email, ...values }, resendBefore) {
      // Only the winning write may enqueue mail. A concurrent confirmation must never be undone.
      const data = { ...values, utmJson: utm, status: 'pending' as const, confirmedAt: null, unsubscribedAt: null };
      const rows = await db.insert(subscribers).values({ ...data, id: subscriberId, email })
        .onConflictDoUpdate({
          target: subscribers.email,
          set: data,
          setWhere: sql`${and(eq(subscribers.id, subscriberId), inArray(subscribers.status, ['pending', 'unsubscribed']),
            or(eq(subscribers.source, 'checkout'), lte(subscribers.consentAt, resendBefore)))}`,
        }).returning(id);
      return rows.length === 1;
    },

    async setUnsubscribeHash(subscriberId, hash) {
      await db.update(subscribers).set({ unsubscribeTokenHash: hash }).where(eq(subscribers.id, subscriberId));
    },

    async canConfirm(hash, after) {
      return (await db.select(id).from(subscribers).where(confirmable(hash, after)).limit(1)).length === 1;
    },

    async confirm(hash, after, now) {
      const rows = await db.update(subscribers).set({ status: 'active', confirmedAt: now, confirmTokenHash: null })
        .where(confirmable(hash, after)).returning(id);
      return rows.length === 1;
    },

    async canUnsubscribe(hash) {
      return (await db.select(id).from(subscribers).where(removable(hash)).limit(1)).length === 1;
    },

    async unsubscribe(hash, now) {
      const rows = await db.update(subscribers)
        .set({ status: 'unsubscribed', confirmTokenHash: null, unsubscribedAt: now })
        .where(and(removable(hash), ne(subscribers.status, 'unsubscribed'))).returning(id);
      if (rows.length) return true;
      const [previous] = await db.select(id).from(subscribers)
        .where(and(eq(subscribers.unsubscribeTokenHash, hash), eq(subscribers.status, 'unsubscribed'))).limit(1);
      return Boolean(previous);
    },
  };
}
