// Recipe search (GET /{locale}/ara) and favourites card lookup (GET /api/recipes/cards).
import { z } from 'zod';
import { CATEGORY_KEYS } from '@/services/content/category';
import { DIET_TAGS } from '@/services/recipe/diet';
import { DIFFICULTIES } from './admin/post';
import { localeSchema } from './content';

export const MAX_MINUTES_OPTIONS = [30, 60, 120] as const;

// Empty form controls are valid. Keep tolerant parsing for links, while reporting malformed searches in the UI.
const field = <T extends z.ZodType>(schema: T) => z.preprocess((v) => v === '' ? undefined : v, schema.optional());

export const searchFormSchema = z.object({
  q: field(z.string().trim().max(100).refine((v) => !v || /[\p{L}\p{N}]/u.test(v)).transform((v) => v || undefined)),
  sure: field(z.enum(['30', '60', '120']).transform(Number)),
  zorluk: field(z.enum(DIFFICULTIES)),
  etiket: field(z.enum(DIET_TAGS)),
  kategori: field(z.enum(CATEGORY_KEYS)),
  video: field(z.literal('1').transform(() => true)),
  sayfa: z.string().regex(/^[1-9]\d?$/).transform(Number).pipe(z.number().max(50)).default(1),
});

const first = (v: unknown) => (Array.isArray(v) ? v[0] : v);
const fields = searchFormSchema.shape;
const rawSearchSchema = z.object({
  q: z.preprocess(first, fields.q.catch(undefined)),
  sure: z.preprocess(first, fields.sure.catch(undefined)),
  zorluk: z.preprocess(first, fields.zorluk.catch(undefined)),
  etiket: z.preprocess(first, fields.etiket.catch(undefined)),
  kategori: z.preprocess(first, fields.kategori.catch(undefined)),
  video: z.preprocess(first, fields.video.catch(undefined)),
  sayfa: z.preprocess(first, fields.sayfa.catch(1)),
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
