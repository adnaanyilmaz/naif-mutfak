import { describe, expect, it, vi } from 'vitest';
import type { SiteSettingsRepo } from '@/repositories/site-settings';
import { authorView, getAuthor, saveAuthor, setAuthorPhoto } from './author.service';

function fakeRepo(stored: unknown = null): SiteSettingsRepo {
  return { get: vi.fn(async () => stored), set: vi.fn(async () => undefined) };
}
const admin = { email: 'admin@example.com' };

describe('author settings', () => {
  it('is empty until saved, also for malformed rows', async () => {
    const empty = { name: '', bio: { tr: '', en: '', ar: '' }, photoKey: null };
    expect(await getAuthor({ settings: fakeRepo() })).toEqual(empty);
    expect(await getAuthor({ settings: fakeRepo({ name: 5 }) })).toEqual(empty);
  });

  it('saves name and bios but keeps the stored photo', async () => {
    const settings = fakeRepo({ name: 'Eski', bio: { tr: '', en: '', ar: '' }, photoKey: 'site/author/11111111-1111-4111-8111-111111111111.jpg' });
    await saveAuthor({ settings }, admin, { name: ' Naif ', bio: { tr: 'Merhaba', en: '', ar: '' } });
    expect(settings.set).toHaveBeenCalledWith('author', { name: 'Naif', bio: { tr: 'Merhaba', en: '', ar: '' }, photoKey: 'site/author/11111111-1111-4111-8111-111111111111.jpg' }, expect.objectContaining({ action: 'settings.author.update' }));
  });

  it('swaps the photo and returns the previous key', async () => {
    const settings = fakeRepo({ name: 'N', bio: { tr: '', en: '', ar: '' }, photoKey: 'site/author/22222222-2222-4222-8222-222222222222.jpg' });
    expect(await setAuthorPhoto({ settings }, 'site/author/33333333-3333-4333-8333-333333333333.jpg', { actorEmail: 'a', action: 'x', entityType: 'settings', entityId: 'author', diff: null })).toEqual({ previousKey: 'site/author/22222222-2222-4222-8222-222222222222.jpg' });
  });

  it('builds the public view with a fallback to the Turkish bio', () => {
    const v = authorView({ name: 'Naif', bio: { tr: 'Merhaba', en: '', ar: '' }, photoKey: 'site/author/11111111-1111-4111-8111-111111111111.jpg' }, 'en', 'https://m');
    expect(v).toEqual({ name: 'Naif', bio: 'Merhaba', photoUrl: 'https://m/cdn-cgi/image/width=240,format=auto/site/author/11111111-1111-4111-8111-111111111111.jpg' });
    expect(authorView({ name: '', bio: { tr: '', en: '', ar: '' }, photoKey: null }, 'tr', 'https://m')).toBeNull();
  });
});
