import { describe, expect, it } from 'vitest';
import type { SearchablePost } from '@/repositories/posts';
import { foldText, matchesRecipe, searchRecipes } from './search';

const base: SearchablePost = {
  id: 'p', locale: 'tr', slug: 'p', title: 'Poğaça', dek: 'Yumuşacık', category: 'pogaca-acma-corek', heroImageKey: null, heroImageAlt: null,
  isRecipe: true, publishedAt: null, prepMinutes: 20, cookMinutes: 25, restMinutes: null, difficulty: 'easy', youtubeVideoId: null,
  keywords: ['kahvaltı'], ingredientNames: ['un', 'beyaz peynir'], dietTags: ['vegetarian'],
};
const post = (over: Partial<SearchablePost>): SearchablePost => ({ ...base, ...over });

describe('foldText', () => {
  it('ignores case and diacritics, including Turkish dotless i and Arabic harakat', () => {
    expect(foldText('POĞAÇA', 'tr')).toBe('pogaca');
    expect(foldText('Islak KIŞ', 'tr')).toBe('islak kis');
    expect(foldText('خُبْز', 'ar')).toBe('خبز');
  });
});

describe('matchesRecipe', () => {
  it('needs every word somewhere in title, summary, keywords or ingredients', () => {
    expect(matchesRecipe(base, { q: 'pogaca peynir' }, 'tr')).toBe(true);
    expect(matchesRecipe(base, { q: 'pogaca zeytin' }, 'tr')).toBe(false);
  });

  it('applies time, difficulty, diet, category and video filters', () => {
    expect(matchesRecipe(base, { maxMinutes: 30 }, 'tr')).toBe(false);
    expect(matchesRecipe(base, { maxMinutes: 60, difficulty: 'easy', diet: 'vegetarian', category: 'pogaca-acma-corek' }, 'tr')).toBe(true);
    expect(matchesRecipe(base, { diet: 'vegan' }, 'tr')).toBe(false);
    expect(matchesRecipe(base, { video: true }, 'tr')).toBe(false);
    expect(matchesRecipe(post({ prepMinutes: null, cookMinutes: null }), { maxMinutes: 60 }, 'tr')).toBe(false);
  });
});

describe('searchRecipes', () => {
  const rows = Array.from({ length: 30 }, (_, i) => post({ id: `p${i}`, slug: `p${i}` }));

  it('pages the matches and reports the total', async () => {
    const deps = { posts: { listSearchable: async () => rows }, mediaBaseUrl: 'https://m' };
    const page2 = await searchRecipes(deps, 'tr', { q: 'poğaça' }, 2);
    expect(page2.total).toBe(30);
    expect(page2.results.map((r) => r.id)).toEqual(rows.slice(24).map((r) => r.id));
    expect(page2.hasNext).toBe(false);
  });

  it('returns nothing without a query or filter', async () => {
    const deps = { posts: { listSearchable: async () => rows }, mediaBaseUrl: 'https://m' };
    expect((await searchRecipes(deps, 'tr', {}, 1)).total).toBe(0);
  });
});
