import { and, eq, gt, isNull, lt, notExists, sql } from 'drizzle-orm';
import {
  adminAuditLog, comments, orders, posts, postTranslations, products, productTranslations, productVariants, siteSettings, subscribers, webhookEvents,
} from '@/db/schema';
import type { Db } from '@/lib/cloudflare/db';
import { purgeExpired } from './admin-accounts';

// No status/locale filters. Drizzle decodes JSON columns before scanning, so malformed
// JSON aborts the inventory and escaped keys survive. Include historical audit keys.
const sources = [
  [posts, posts.heroImageKey],
  [postTranslations, postTranslations.instructionsJson],
  [postTranslations, postTranslations.bodyMd],
  [postTranslations, postTranslations.aiReportJson],
  [products, products.coverImageKey],
  [productTranslations, productTranslations.descriptionMd],
  [productVariants, productVariants.pdfR2Key],
  [siteSettings, siteSettings.valueJson],
  [adminAuditLog, adminAuditLog.diffJson],
  [comments, comments.body],
  [subscribers, subscribers.referrerPath],
] as const;

export function createMaintenanceRepo(db: Db) {
  return {
    async deleteAbandonedOrders(before: Date): Promise<number> {
      const event = db.select({ id: webhookEvents.id }).from(webhookEvents).where(eq(webhookEvents.orderId, orders.id));
      const result = await db.delete(orders).where(and(
        eq(orders.status, 'pending'),
        isNull(orders.providerOrderId),
        lt(orders.createdAt, before),
        notExists(event),
      ));
      return result.meta.changes;
    },

    async *referenceSources(): AsyncGenerator<string> {
      // Keyset pagination keeps large Markdown and audit histories out of memory.
      const rowId = sql<number>`rowid`;
      const limit = 100;
      for (const [table, column] of sources) {
        let after: number | undefined;
        while (true) {
          const rows = await db.select({ rowId, value: column }).from(table)
            .where(after === undefined ? undefined : gt(rowId, after)).orderBy(rowId).limit(limit);
          for (const { rowId, value } of rows) {
            if (value !== null) yield typeof value === 'string' ? value : JSON.stringify(value);
            after = rowId;
          }
          if (rows.length < limit) break;
        }
      }
    },

    purgeExpired: (now: Date) => purgeExpired(db, now),
  };
}

export type MaintenanceRepo = ReturnType<typeof createMaintenanceRepo>;
