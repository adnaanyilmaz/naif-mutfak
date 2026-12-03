import { describe, expect, it, vi } from 'vitest';
import type { PostsRepo, PostSummary } from '@/repositories/posts';
import { listRelatedPosts } from './posts.service';

const post = (id: string, category: string): PostSummary => ({
  id, locale: 'tr', slug: id, title: id, dek: null, category, heroImageKey: null, heroImageAlt: null, isRecipe: true,
  publishedAt: null, prepMinutes: null, cookMinutes: null, restMinutes: null, difficulty: null, youtubeVideoId: null,
});

function repo(all: PostSummary[]): PostsRepo {
  return {
    listPublished: vi.fn(async (_l, o) => all.filter((p) => !o.category || p.category === o.category).slice(0, o.limit)),
    countPublishedByCategory: vi.fn(async () => []),
    findPublishedBySlug: vi.fn(async () => null),
    listPublishedAlternates: vi.fn(async () => []),
  };
}

describe('listRelatedPosts', () => {
  const all = [post('self', 'ekmekler'), post('a', 'tatlilar'), post('b', 'ekmekler'), post('c', 'kekler'), post('d', 'kekler')];

  it('prefers the same category, fills with newest others, never repeats or includes itself', async () => {
    const out = await listRelatedPosts({ posts: repo(all), mediaBaseUrl: 'https://m' }, 'tr', { id: 'self', category: 'ekmekler' });
    expect(out.map((p) => p.id)).toEqual(['b', 'a', 'c']);
  });

  it('ignores unknown categories', async () => {
    const out = await listRelatedPosts({ posts: repo(all), mediaBaseUrl: 'https://m' }, 'tr', { id: 'a', category: 'legacy' });
    expect(out.map((p) => p.id)).toEqual(['self', 'b', 'c']);
  });
});
