import { z } from 'zod';
import { localeSchema, utmSchema } from './content';

export const SUBSCRIBER_SOURCES = ['footer', 'recipe_card', 'ebook_callout', 'popup', 'checkout'] as const;

/** POST /api/subscribers — `checkout` is a historical source, never accepted from the browser. */
export const subscribeInputSchema = z.object({
  email: z.email().max(254),
  locale: localeSchema,
  source: z.enum(['footer', 'recipe_card', 'ebook_callout', 'popup']),
  consent: z.literal(true),
  referrerPath: z
    .string()
    .max(300)
    .regex(/^\/(?!\/)[^\s?#]*$/)
    .nullish()
    .transform((v) => v && !/^\/(tr|en|ar)\/(library|newsletter)\//.test(v) ? v : null),
  utm: utmSchema.nullish().transform((v) => v ?? null),
});

/** POST /api/checkout — price, currency and email are never accepted from the client. */
export const checkoutInputSchema = z.object({
  variantId: z.uuid(),
  locale: localeSchema,
});

/** GET /api/download/[token] */
export const downloadTokenParamSchema = z
  .string()
  .max(1024)
  .regex(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);

export const downloadRequestSchema = z.strictObject({ libToken: downloadTokenParamSchema.optional() });

export const newsletterActionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('confirm'), token: z.string().regex(/^[A-Za-z0-9_-]{43}$/) }),
  z.object({ action: z.literal('unsubscribe'), token: z.string().regex(/^[a-f0-9]{64}$/) }),
]);

export type SubscribeInputBody = z.infer<typeof subscribeInputSchema>;

/** GET /api/orders/status?locale= */
export const orderStatusQuerySchema = z.object({ locale: localeSchema });

/** POST /api/checkout/test (local development only) */
export const testCheckoutInputSchema = z.object({ orderRef: z.uuid(), locale: localeSchema });
