// Recipe search: Turkish/Arabic-aware matching done in the service, so "pogaca" finds "Poğaça".
// Loads every published post of one locale per search; fine for a few hundred recipes (see roadmap).
import type { PostsRepo, SearchablePost } from '@/repositories/posts';
import type { SearchFilters } from '@/validators/search';
import type { Locale } from '@/validators/content';
import { toCardView, type PostCardView } from './posts.service';

export const SEARCH_PAGE_SIZE = 24;

/** Lower case (locale rules), no diacritics or Arabic harakat, Turkish ı → i. */
export function foldText(s: string, locale: Locale): string {
  return s
    .toLocaleLowerCase(locale)
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/ı/g, 'i')
    .replace(/\s+/g, ' ')
    .trim();
}

function totalMinutes(p: SearchablePost): number | null {
  const parts = [p.prepMinutes, p.cookMinutes, p.restMinutes].filter((v): v is number => v !== null);
  return parts.length > 0 ? parts.reduce((a, b) => a + b, 0) : null;
}

export function hasCriteria(f: SearchFilters): boolean {
  return Boolean(f.q || f.maxMinutes || f.difficulty || f.diet || f.category || f.video);
}

export function matchesRecipe(p: SearchablePost, f: SearchFilters, locale: Locale): boolean {
  if (f.category && p.category !== f.category) return false;
  if (f.difficulty && p.difficulty !== f.difficulty) return false;
  if (f.diet && !p.dietTags.includes(f.diet)) return false;
  if (f.video && !p.youtubeVideoId) return false;
  if (f.maxMinutes) {
    const total = totalMinutes(p);
    if (total === null || total > f.maxMinutes) return false;
  }
  if (f.q) {
    const haystack = foldText([p.title, p.dek ?? '', ...p.keywords, ...p.ingredientNames].join(' '), locale);
    if (!foldText(f.q, locale).split(' ').every((word) => haystack.includes(word))) return false;
  }
  return true;
}

export interface SearchResult {
  results: PostCardView[];
  total: number;
  page: number;
  hasNext: boolean;
}

export async function searchRecipes(
  deps: { posts: Pick<PostsRepo, 'listSearchable'>; mediaBaseUrl: string },
  locale: Locale,
  filters: SearchFilters,
  page: number,
): Promise<SearchResult> {
  if (!hasCriteria(filters)) return { results: [], total: 0, page: 1, hasNext: false };
  const matches = (await deps.posts.listSearchable(locale)).filter((p) => matchesRecipe(p, filters, locale));
  const start = (page - 1) * SEARCH_PAGE_SIZE;
  return {
    results: matches.slice(start, start + SEARCH_PAGE_SIZE).map((p) => toCardView(p, deps.mediaBaseUrl)),
    total: matches.length,
    page,
    hasNext: start + SEARCH_PAGE_SIZE < matches.length,
  };
}
