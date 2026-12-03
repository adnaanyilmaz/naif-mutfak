import { describe, expect, it, vi } from 'vitest';
import type { SiteSettingsRepo } from '@/repositories/site-settings';
import { isEbookStoreOpen, setEbookStoreOpen } from './store.service';

function fakeRepo(stored: unknown = null): SiteSettingsRepo {
  return { get: vi.fn(async () => stored), set: vi.fn(async () => undefined) };
}

describe('isEbookStoreOpen', () => {
  it('is closed until explicitly opened, including for malformed rows', async () => {
    expect(await isEbookStoreOpen({ settings: fakeRepo() })).toBe(false);
    expect(await isEbookStoreOpen({ settings: fakeRepo({ ebooksEnabled: 'yes' }) })).toBe(false);
  });

  it('returns the stored state', async () => {
    expect(await isEbookStoreOpen({ settings: fakeRepo({ ebooksEnabled: true }) })).toBe(true);
    expect(await isEbookStoreOpen({ settings: fakeRepo({ ebooksEnabled: false }) })).toBe(false);
  });
});

describe('setEbookStoreOpen', () => {
  it('stores the state with an audit entry', async () => {
    const settings = fakeRepo();
    await setEbookStoreOpen({ settings }, { email: 'admin@example.com' }, true);
    expect(settings.set).toHaveBeenCalledWith(
      'store',
      { ebooksEnabled: true },
      expect.objectContaining({ actorEmail: 'admin@example.com', action: 'settings.store.update', diff: { ebooksEnabled: true } }),
    );
  });
});
