import { describe, expect, it, vi } from 'vitest';
import type { PostDetail, PostsRepo, PostSummary } from '@/repositories/posts';
import { featuredIngredients, getPublishedRecipe, categoryPath, listActiveCategories, listCategoryTiles, listPosts, toRecipe, type ContentDeps } from './posts.service';

const summary: PostSummary = {
  id: 'p1',
  locale: 'tr',
  slug: 'koy-ekmegi',
  title: 'Köy Ekmeği',
  dek: null,
  category: 'ekmekler',
  heroImageKey: null,
  heroImageAlt: null,
  isRecipe: true,
  publishedAt: new Date('2026-01-01T00:00:00Z'),
  prepMinutes: 20,
  cookMinutes: 40,
  restMinutes: null,
  difficulty: 'easy',
  youtubeVideoId: null,
};

function fakeRepo(counts: Array<{ category: string; count: number }> = []): PostsRepo {
  return {
    listPublished: vi.fn(async () => [summary]),
    countPublishedByCategory: vi.fn(async () => counts),
    findPublishedBySlug: vi.fn(async () => null),
    listPublishedAlternates: vi.fn(async () => []),
    listSearchable: vi.fn(async () => []),
    listPublishedByIds: vi.fn(async () => []),
  };
}

function deps(posts: PostsRepo): Pick<ContentDeps, 'posts' | 'mediaBaseUrl'> {
  return { posts, mediaBaseUrl: 'https://media.example' };
}

describe('listPosts', () => {
  it('passes the category filter to the repository', async () => {
    const posts = fakeRepo();
    const cards = await listPosts(deps(posts), 'tr', { category: 'ekmekler' });
    expect(posts.listPublished).toHaveBeenCalledWith('tr', { limit: 12, offset: 0, category: 'ekmekler' });
    expect(cards[0]).toMatchObject({ slug: 'koy-ekmegi', category: 'ekmekler', totalMinutes: 60, videoId: null });
  });

  it('lists every category when no filter is given', async () => {
    const posts = fakeRepo();
    await listPosts(deps(posts), 'tr');
    expect(posts.listPublished).toHaveBeenCalledWith('tr', { limit: 12, offset: 0 });
  });
});

describe('listActiveCategories', () => {
  it('returns only categories with published posts, in display order', async () => {
    const posts = fakeRepo([
      { category: 'tatlilar', count: 1 },
      { category: 'ekmekler', count: 2 },
      { category: 'legacy', count: 3 },
    ]);
    expect(await listActiveCategories(deps(posts), 'tr')).toEqual(['ekmekler', 'tatlilar']);
  });
});

describe('listCategoryTiles', () => {
  it('returns one tile per active category with its count and newest post image', async () => {
    const posts = fakeRepo([
      { category: 'tatlilar', count: 1 },
      { category: 'ekmekler', count: 2 },
      { category: 'legacy', count: 3 },
    ]);
    const tiles = await listCategoryTiles(deps(posts), 'tr');
    expect(tiles.map((t) => [t.category, t.count])).toEqual([['ekmekler', 2], ['tatlilar', 1]]);
    expect(posts.listPublished).toHaveBeenCalledWith('tr', { limit: 1, offset: 0, category: 'tatlilar' });
    expect(tiles[0]).toHaveProperty('imageUrl', null);
  });

  it('is empty when nothing is published', async () => {
    expect(await listCategoryTiles(deps(fakeRepo()), 'tr')).toEqual([]);
  });
});

describe('toRecipe', () => {
  const detail: PostDetail = {
    ...summary,
    bodyMd: '',
    seoTitle: null,
    seoDescription: null,
    yieldUnit: null,
    equipment: null,
    tips: null,
    storageNote: null,
    servingNote: null,
    relatedPostIds: null,
    dietTags: null,
    allergens: null,
    nutrition: null,
    ingredients: [{ items: [{ id: 'i1', quantity: 500, unit: 'g', name: 'Un', scalable: true }] }],
    instructions: [
      {
        steps: [
          { id: 's1', text: 'Yoğurun.', imageKey: 'posts/p1/step one.jpg' },
          { id: 's2', text: 'Pişirin.' },
        ],
      },
    ],
    keywords: null,
    cuisine: null,
    baseServings: 4,
    featuredProductId: null,
    youtubeVideoId: null,
    updatedAt: new Date('2026-01-02T00:00:00Z'),
  };

  it('loads only published recipes and resolves the localized canonical URL', async () => {
    const posts = fakeRepo();
    const d = { ...deps(posts), siteUrl: 'https://example.com/' };
    posts.findPublishedBySlug = async () => null;
    expect(await getPublishedRecipe(d, 'tr', detail.slug)).toBeNull();
    posts.findPublishedBySlug = async () => ({ ...detail, isRecipe: false });
    expect(await getPublishedRecipe(d, 'tr', detail.slug)).toBeNull();
    posts.findPublishedBySlug = async () => detail;
    expect((await getPublishedRecipe(d, 'tr', detail.slug))?.canonicalUrl).toBe('https://example.com/tr/blog/' + detail.slug);
  });

  it('shows up to four distinct ingredient names in recipe order across groups', () => {
    const group = (...names: string[]) => ({ items: names.map((name) => ({ id: name, quantity: null, name, scalable: false })) });
    expect(featuredIngredients([group('Un', 'Su'), group(' Un ', 'Tuz', 'Maya', 'Yağ')])).toEqual(['Un', 'Su', 'Tuz', 'Maya']);
    expect(featuredIngredients([])).toEqual([]);
  });

  it('exposes the video only when a valid id is set', () => {
    expect(toRecipe(detail, 'https://media.example')?.video).toBeNull();
    expect(toRecipe({ ...detail, youtubeVideoId: 'not-an-id' }, 'https://media.example')?.video).toBeNull();
    expect(toRecipe({ ...detail, youtubeVideoId: 'dQw4w9WgXcQ' }, 'https://media.example')?.video).toEqual({
      youtubeId: 'dQw4w9WgXcQ',
    });
  });

  it('maps step images to sized public urls, keyed by step id', () => {
    const recipe = toRecipe(detail, 'https://media.example/');
    expect(recipe?.stepImageUrls).toEqual({
      s1: 'https://media.example/cdn-cgi/image/width=1080,format=auto/posts/p1/step%20one.jpg',
    });
  });

  it('returns null for non-recipes', () => {
    expect(toRecipe({ ...detail, isRecipe: false }, 'https://media.example')).toBeNull();
  });
});

describe('categoryPath', () => {
  it('builds the localized category url', () => {
    expect(categoryPath('ar', 'borek-katmer')).toBe('/ar/blog/kategori/borek-katmer');
  });
});
