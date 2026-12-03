// Favourites live only in the visitor's browser (localStorage), so no account or personal data is stored.
import { z } from 'zod';
import { MAX_FAVORITES } from '@/validators/search';

export const FAVORITES_KEY = 'nm:favorites';

const storedSchema = z.array(z.guid());

/** Malformed or foreign data reads as "no favourites". */
export function parseFavorites(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = storedSchema.safeParse(JSON.parse(raw));
    return parsed.success ? [...new Set(parsed.data)].slice(0, MAX_FAVORITES) : [];
  } catch {
    return [];
  }
}

/** Newest first; the oldest drops off past the limit. */
export function toggleFavorite(ids: readonly string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((x) => x !== id) : [id, ...ids].slice(0, MAX_FAVORITES);
}
