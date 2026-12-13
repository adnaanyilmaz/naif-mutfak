import { describe, expect, it, vi } from 'vitest';
import type { CleanupBucket } from '@/lib/cloudflare/r2';
import { runDailyMaintenance } from './maintenance.service';

const now = new Date('2026-12-01T00:00:00Z');
const yesterday = new Date(now.getTime() - 86_400_000);
const old = new Date(yesterday.getTime() - 1);
const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const image = `posts/${id}/${id}.avif`;
const cover = `products/${id}/${id}.jpg`;
const photo = `site/author/${id}.webp`;
const pdf = `ebooks/${id}/${id}/${id}.pdf`;

function bucket(keys: string[]) {
  const objects = keys.map((key) => ({ key, uploaded: old }));
  return {
    list: vi.fn(async (cursor: string | undefined) => cursor === undefined
      ? { objects: objects.slice(0, 1), cursor: 'next' }
      : { objects: objects.slice(1), cursor: undefined }),
    delete: vi.fn(async (_keys: string[]) => {}),
  } satisfies CleanupBucket;
}

function setup() {
  const repo = {
    deleteAbandonedOrders: vi.fn(async (_date: Date) => 3),
    purgeExpired: vi.fn(async (_date: Date) => 4),
    async *referenceSources() {
      yield `![test](https://old.host/cdn-cgi/image/width=600/${image}?a=b)`;
      yield `[cover]: /media/${encodeURIComponent(cover)}`;
    },
  };
  return { repo, buckets: { media: bucket([image, cover, photo]), ebooks: bucket([pdf]) } };
}

describe('daily maintenance', () => {
  it('paginates both buckets, retains Markdown references and counts only completed deletions', async () => {
    const deps = setup();
    const result = await runDailyMaintenance(deps, now);
    expect(deps.repo.deleteAbandonedOrders).toHaveBeenCalledWith(new Date('2026-11-29T00:00:00Z'));
    expect(deps.repo.purgeExpired).toHaveBeenCalledWith(now);
    expect(deps.buckets.media.list).toHaveBeenCalledWith('next');
    expect(deps.buckets.ebooks.list).toHaveBeenCalledWith('next');
    expect(deps.buckets.media.delete.mock.calls).toEqual([[[photo]]]);
    expect(deps.buckets.ebooks.delete.mock.calls).toEqual([[[pdf]]]);
    expect(result).toEqual({ orders: 3, media: 1, ebooks: 1, expired: 4, failures: 0 });
  });

  it('leaves recent, exactly 24h, malformed, unsupported and wrong-bucket keys alone', async () => {
    const deps = setup();
    deps.buckets.media.list.mockResolvedValue({
      objects: [
        { key: photo, uploaded: yesterday },
        { key: photo, uploaded: now },
        ...[pdf, photo + '.tmp', 'backup/' + photo, photo.replace('webp', 'avif'),
          `posts/seed/${id}.jpg`, `posts/${id}/fixed.jpg`, cover.replace('.jpg', '.avif')].map((key) => ({ key, uploaded: old })),
      ],
      cursor: undefined,
    });
    deps.buckets.ebooks = bucket([photo, pdf.replace(id, 'seed'), pdf + '.bak']);
    await runDailyMaintenance(deps, now);
    expect(deps.buckets.media.delete).not.toHaveBeenCalled();
    expect(deps.buckets.ebooks.delete).not.toHaveBeenCalled();
  });

  it('aborts both buckets on a partial inventory failure and still purges credentials', async () => {
    const deps = setup();
    deps.repo.referenceSources = async function* () {
      yield image;
      throw new Error('inventory incomplete');
    };
    expect(await runDailyMaintenance(deps, now)).toMatchObject({ failures: 1, orders: 3, expired: 4 });
    expect(deps.buckets.media.list).not.toHaveBeenCalled();
    expect(deps.buckets.ebooks.list).not.toHaveBeenCalled();
  });

  it('isolates order, bucket and session errors without disclosing them', async () => {
    const deps = setup();
    deps.repo.deleteAbandonedOrders.mockRejectedValue(new Error('sensitive'));
    deps.buckets.media.delete.mockRejectedValue(new Error('sensitive'));
    deps.repo.purgeExpired.mockRejectedValue(new Error('sensitive'));
    expect(await runDailyMaintenance(deps, now)).toEqual({ orders: 0, media: 0, ebooks: 1, expired: 0, failures: 3 });
  });
});
