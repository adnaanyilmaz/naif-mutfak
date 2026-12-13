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
export const RECIPE_PAGE_SECTIONS = ['timers', 'cookMode', 'share', 'related', 'newsletter', 'updatedDate', 'diet', 'nutrition', 'search', 'favorites', 'comments', 'ratings', 'author'] as const;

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
  comments: shown,
  ratings: shown,
  author: shown,
});

export type RecipePageSettings = z.infer<typeof recipePageSettingsSchema>;

export const DEFAULT_RECIPE_PAGE_SETTINGS: RecipePageSettings = recipePageSettingsSchema.parse({});

const bioText = z.string().trim().max(600);

/** Stored shape of `site_settings` key `author`. */
export const authorSettingsSchema = z.object({
  name: z.string().trim().max(80),
  bio: z.object({ tr: bioText, en: bioText, ar: bioText }),
  photoKey: z.string().regex(/^site\/author\/[0-9a-f-]{36}\.(?:jpg|png|webp)$/).nullable(),
});
export type AuthorSettings = z.infer<typeof authorSettingsSchema>;

export const authorInputSchema = authorSettingsSchema.omit({ photoKey: true });
export type AuthorInput = z.infer<typeof authorInputSchema>;

export const legalSettingsSchema = z.object({
  name: z.string().trim().min(1).max(160),
  address: z.string().trim().min(1).max(600),
  email: z.string().trim().pipe(z.email().max(254)),
  taxOffice: z.string().trim().max(120).default(''),
  taxNumber: z.string().trim().max(32).regex(/^[\p{L}\p{N} -]*$/u).default(''),
  updated: z.union([z.iso.date(), z.literal('')]).default(''),
});
export type LegalSettings = z.infer<typeof legalSettingsSchema>;
