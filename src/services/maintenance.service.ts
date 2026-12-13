import type { CleanupBucket, UploadBucket } from '@/lib/cloudflare/r2';
import type { MaintenanceRepo } from '@/repositories/maintenance';
import { isGeneratedKey, referencedKeys } from './admin/upload-policy';

export interface MaintenanceDeps {
  repo: MaintenanceRepo;
  buckets: Record<UploadBucket, CleanupBucket>;
}

const DAY = 86_400_000;

export async function runDailyMaintenance({ repo, buckets }: MaintenanceDeps, now: Date) {
  const counts = { orders: 0, media: 0, ebooks: 0, expired: 0, failures: 0 };

  async function attempt(step: () => Promise<void>) {
    try {
      await step();
    } catch {
      counts.failures++;
    }
  }

  await attempt(async () => {
    counts.orders = await repo.deleteAbandonedOrders(new Date(now.getTime() - 2 * DAY));
  });

  await attempt(async () => {
    // Finish the entire inventory before either bucket can be touched.
    const references = new Set<string>();
    for await (const source of repo.referenceSources()) {
      for (const key of referencedKeys(source)) references.add(key);
    }

    const cutoff = now.getTime() - DAY;
    for (const name of ['media', 'ebooks'] as const) {
      await attempt(async () => {
        const bucket = buckets[name];
        let cursor: string | undefined;
        do {
          const page = await bucket.list(cursor);
          const keys = page.objects
            .filter(({ key, uploaded }) => uploaded.getTime() < cutoff && isGeneratedKey(name, key) && !references.has(key))
            .map(({ key }) => key);
          if (keys.length) {
            await bucket.delete(keys);
            counts[name] += keys.length;
          }
          cursor = page.cursor;
        } while (cursor);
      });
    }
  });

  await attempt(async () => {
    counts.expired = await repo.purgeExpired(now);
  });
  return counts;
}
