import { z } from 'zod';
import { MAX_SERVINGS, MIN_SERVINGS } from '@/services/recipe/scale';

export const printQuerySchema = z.object({
  s: z.string().regex(/^[1-9]\d?$/).transform(Number).pipe(z.number().int().min(MIN_SERVINGS).max(MAX_SERVINGS)).optional(),
  u: z.enum(['cups', 'g']).default('cups'),
});
