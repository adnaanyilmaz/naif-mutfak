// Recipe search (GET /{locale}/ara) and favourites card lookup (GET /api/recipes/cards).
import { z } from 'zod';
import { CATEGORY_KEYS } from '@/services/content/category';
import { DIET_TAGS } from '@/services/recipe/diet';
import { DIFFICULTIES } from './admin/post';
import { localeSchema } from './content';

export const MAX_MINUTES_OPTIONS = [30, 60, 120] as const;

const first = (v: unknown) => (Array.isArray(v) ? v[0] : v);
/** Unknown or malformed values are ignored rather than failing the page. */
const optional = <T extends z.ZodType>(schema: T) => z.preprocess(first, schema.optional().catch(undefined));

const rawSearchSchema = z.object({
  q: optional(z.string().trim().max(100).transform((v) => v || undefined)),
  sure: optional(z.enum(['30', '60', '120']).transform(Number)),
  zorluk: optional(z.enum(DIFFICULTIES)),
  etiket: optional(z.enum(DIET_TAGS)),
  kategori: optional(z.enum(CATEGORY_KEYS)),
  video: optional(z.literal('1').transform(() => true)),
  sayfa: z.preprocess(first, z.coerce.number().int().min(1).max(50).catch(1)).default(1),
});

export interface SearchFilters {
  q?: string;
  maxMinutes?: number;
  difficulty?: (typeof DIFFICULTIES)[number];
  diet?: (typeof DIET_TAGS)[number];
  category?: (typeof CATEGORY_KEYS)[number];
  video?: boolean;
}

/** URL params (Turkish names in every locale, like `/blog/kategori`) → filters + page. */
export const searchQuerySchema = rawSearchSchema.transform((r) => {
  const out: SearchFilters & { page: number } = { page: r.sayfa };
  if (r.q) out.q = r.q;
  if (r.sure) out.maxMinutes = r.sure;
  if (r.zorluk) out.difficulty = r.zorluk;
  if (r.etiket) out.diet = r.etiket;
  if (r.kategori) out.category = r.kategori;
  if (r.video) out.video = true;
  return out;
});

export const MAX_FAVORITES = 50;

export const recipeCardsQuerySchema = z.object({
  locale: localeSchema,
  ids: z
    .string()
    .max(MAX_FAVORITES * 40)
    .transform((s) => [...new Set(s.split(',').filter(Boolean))])
    .pipe(z.array(z.guid()).min(1).max(MAX_FAVORITES)),
});
