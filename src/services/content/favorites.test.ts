import { describe, expect, it } from 'vitest';
import { parseFavorites, toggleFavorite } from './favorites';

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';

describe('favourites storage', () => {
  it('reads stored ids and ignores anything malformed', () => {
    expect(parseFavorites(JSON.stringify([A, A, B]))).toEqual([A, B]);
    expect(parseFavorites('{"x":1}')).toEqual([]);
    expect(parseFavorites('not json')).toEqual([]);
    expect(parseFavorites(null)).toEqual([]);
  });

  it('adds to the front and removes on a second toggle', () => {
    expect(toggleFavorite([A], B)).toEqual([B, A]);
    expect(toggleFavorite([B, A], B)).toEqual([A]);
  });

  it('keeps at most 50, dropping the oldest', () => {
    const many = Array.from({ length: 50 }, (_, i) => `${String(i).padStart(8, '0')}-1111-4111-8111-111111111111`);
    const out = toggleFavorite(many, A);
    expect(out).toHaveLength(50);
    expect(out[0]).toBe(A);
    expect(out).not.toContain(many[49]);
  });
});
