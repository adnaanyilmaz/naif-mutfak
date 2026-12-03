import { describe, expect, it, vi } from 'vitest';
import type { SiteSettingsRepo } from '@/repositories/site-settings';
import { getRecipePageSettings, saveRecipePageSettings } from './recipe-page.service';

function fakeRepo(stored: unknown = null): SiteSettingsRepo {
  return { get: vi.fn(async () => stored), set: vi.fn(async () => undefined) };
}
const allOn = { timers: true, cookMode: true, share: true, related: true, newsletter: true, updatedDate: true, diet: true, nutrition: true, search: true, favorites: true, comments: true, ratings: true, author: true };

describe('recipe page settings', () => {
  it('shows every section until changed, also for missing or malformed rows', async () => {
    expect(await getRecipePageSettings({ settings: fakeRepo() })).toEqual(allOn);
    expect(await getRecipePageSettings({ settings: fakeRepo('broken') })).toEqual(allOn);
  });

  it('keeps stored choices and defaults sections added later', async () => {
    expect(await getRecipePageSettings({ settings: fakeRepo({ share: false }) })).toEqual({ ...allOn, share: false });
  });

  it('saves with an audit entry listing hidden sections', async () => {
    const settings = fakeRepo();
    await saveRecipePageSettings({ settings }, { email: 'admin@example.com' }, { ...allOn, related: false });
    expect(settings.set).toHaveBeenCalledWith(
      'recipe_page',
      { ...allOn, related: false },
      expect.objectContaining({ action: 'settings.recipe_page.update', diff: { hidden: ['related'] } }),
    );
  });
});
