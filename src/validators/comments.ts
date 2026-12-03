// Recipe comments and ratings (POST /api/comments, /admin/comments).
import { z } from 'zod';
import { localeSchema } from './content';

export const COMMENT_STATUSES = ['pending', 'approved', 'rejected', 'spam'] as const;
export type CommentStatus = (typeof COMMENT_STATUSES)[number];

export const COMMENT_NAME_MAX = 60;
export const COMMENT_BODY_MAX = 2000;

/** Control characters except newline/tab removed; runs of blank lines collapsed. */
function cleanText(s: string): string {
  return s
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export const commentInputSchema = z.object({
  postId: z.guid(),
  locale: localeSchema,
  name: z.string().max(200).transform(cleanText).pipe(z.string().min(1).max(COMMENT_NAME_MAX)),
  body: z.string().max(COMMENT_BODY_MAX * 2).transform(cleanText).pipe(z.string().min(3).max(COMMENT_BODY_MAX)),
  rating: z.number().int().min(1).max(5).nullable().default(null),
  /** Honeypot: hidden from people, filled by naive bots. */
  website: z.string().max(200).default(''),
  /** Cloudflare Turnstile token (`cf-turnstile-response`). */
  token: z.string().max(4096).default(''),
});

export type CommentInput = z.infer<typeof commentInputSchema>;

export const MODERATION_ACTIONS = ['approve', 'reject', 'spam', 'delete'] as const;

export const moderationInputSchema = z.object({
  id: z.guid(),
  action: z.enum(MODERATION_ACTIONS),
});

export const commentListQuerySchema = z.object({
  status: z.preprocess((v) => (Array.isArray(v) ? v[0] : v), z.enum(COMMENT_STATUSES).catch('pending')).default('pending'),
});
