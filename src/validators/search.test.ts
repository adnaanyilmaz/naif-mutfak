import { describe, expect, it } from 'vitest';
import { recipeCardsQuerySchema, searchFormSchema, searchQuerySchema } from './search';

describe('searchQuerySchema', () => {
  it('distinguishes blank form controls and multilingual text from invalid searches', () => {
    for (const q of ['', 'çörek', 'خُبْز']) {
      expect(searchFormSchema.safeParse({ q, sure: '', etiket: '', zorluk: '', kategori: '' }).success).toBe(true);
    }
    for (const raw of [{ q: 'x'.repeat(101) }, { q: '?!' }, { q: ['a', 'b'] }, { sure: '5' }, { sayfa: '51' }]) {
      expect(searchFormSchema.safeParse(raw).success).toBe(false);
    }
  });

  it('reads the URL filters and drops unknown values', () => {
    expect(searchQuerySchema.parse({ q: '  poğaça ', sure: '30', zorluk: 'easy', etiket: 'nope', video: '1', sayfa: '2' })).toEqual({
      q: 'poğaça', maxMinutes: 30, difficulty: 'easy', video: true, page: 2,
    });
    expect(searchQuerySchema.parse({ sure: '7', sayfa: '-1' })).toEqual({ page: 1 });
  });
});

describe('recipeCardsQuerySchema', () => {
  it('accepts up to 50 ids', () => {
    const id = '11111111-1111-4111-8111-111111111111';
    expect(recipeCardsQuerySchema.parse({ locale: 'tr', ids: `${id},${id}` }).ids).toEqual([id]);
    expect(recipeCardsQuerySchema.safeParse({ locale: 'tr', ids: Array(51).fill(id).map((x, i) => x.slice(0, -2) + String(i).padStart(2, '0')).join(',') }).success).toBe(false);
  });
});
