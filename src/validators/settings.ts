import { z } from 'zod';
import type { SocialLinks } from '@/services/settings/social-links';

const httpsUrl = z.url({ protocol: /^https$/ }).max(300);

/** Stored shape of `site_settings` key `social` (already normalised). */
export const socialLinksSchema = z.object({
  instagram: httpsUrl.nullable(),
  youtube: httpsUrl.nullable(),
  tiktok: httpsUrl.nullable(),
}) satisfies z.ZodType<SocialLinks>;

/** Raw admin form input: URLs or handles, normalised by the service. */
export const socialLinksInputSchema = z.object({
  instagram: z.string().max(300),
  youtube: z.string().max(300),
  tiktok: z.string().max(300),
});

export type SocialLinksInput = z.infer<typeof socialLinksInputSchema>;

/** Stored shape of `site_settings` key `store`. */
export const storeSettingsSchema = z.object({ ebooksEnabled: z.boolean() });

/** Optional recipe page sections the admin can hide (`site_settings` key `recipe_page`). */
export const RECIPE_PAGE_SECTIONS = ['timers', 'cookMode', 'share', 'related', 'newsletter', 'updatedDate', 'diet', 'nutrition', 'search', 'favorites'] as const;

const shown = z.boolean().default(true);
export const recipePageSettingsSchema = z.object({
  timers: shown,
  cookMode: shown,
  share: shown,
  related: shown,
  newsletter: shown,
  updatedDate: shown,
  diet: shown,
  nutrition: shown,
  search: shown,
  favorites: shown,
});

export type RecipePageSettings = z.infer<typeof recipePageSettingsSchema>;

export const DEFAULT_RECIPE_PAGE_SETTINGS: RecipePageSettings = recipePageSettingsSchema.parse({});
