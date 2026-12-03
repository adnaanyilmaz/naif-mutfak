// Comments and ratings: every comment is moderated before it is shown (pending → approved).
import type { CommentsRepo } from '@/repositories/comments';
import type { AdminIdentity } from '@/services/admin/auth.service';
import type { CommentInput, CommentStatus, MODERATION_ACTIONS } from '@/validators/comments';
import type { Locale } from '@/validators/content';

export const COMMENTS_SHOWN = 50;
const MAX_LINKS = 2;

export interface SubmitDeps {
  comments: Pick<CommentsRepo, 'insert'>;
  /** Published post in this locale. */
  postExists: (postId: string, locale: Locale) => Promise<boolean>;
  /** Turnstile check; null when not configured (honeypot + rate limit + moderation still apply). */
  captcha: ((token: string, clientKey: string) => Promise<boolean>) | null;
  limiter: { allow(key: string): Promise<boolean> };
  ratingsEnabled: boolean;
  now: () => Date;
  newId: () => string;
}

export type SubmitResult = { ok: true } | { ok: false; error: 'rate_limited' | 'captcha' | 'not_found' };

export async function submitComment(deps: SubmitDeps, input: CommentInput, clientKey: string): Promise<SubmitResult> {
  if (!(await deps.limiter.allow(clientKey))) return { ok: false, error: 'rate_limited' };
  // Bots that fill the hidden field get the same answer as people, so they learn nothing.
  if (input.website.trim() !== '') return { ok: true };
  if (deps.captcha && !(await deps.captcha(input.token, clientKey))) return { ok: false, error: 'captcha' };
  if (!(await deps.postExists(input.postId, input.locale))) return { ok: false, error: 'not_found' };

  const links = (input.body.match(/https?:\/\/|www\./gi) ?? []).length;
  await deps.comments.insert({
    id: deps.newId(),
    postId: input.postId,
    locale: input.locale,
    authorName: input.name,
    body: input.body,
    rating: deps.ratingsEnabled ? input.rating : null,
    status: links > MAX_LINKS ? 'spam' : 'pending',
    createdAt: deps.now(),
  });
  return { ok: true };
}

export interface CommentView {
  id: string;
  name: string;
  body: string;
  rating: number | null;
  createdAt: string;
}

export interface CommentsView {
  comments: CommentView[];
  summary: { average: number; count: number };
}

export async function getCommentsView(deps: { comments: Pick<CommentsRepo, 'listApproved' | 'ratingSummary'> }, postId: string, locale: Locale): Promise<CommentsView> {
  const [rows, summary] = await Promise.all([deps.comments.listApproved(postId, locale, COMMENTS_SHOWN), deps.comments.ratingSummary(postId)]);
  return {
    comments: rows.map((r) => ({ id: r.id, name: r.authorName, body: r.body, rating: r.rating, createdAt: r.createdAt.toISOString() })),
    summary: { average: Math.round(summary.average * 10) / 10, count: summary.count },
  };
}

const NEXT_STATUS: Record<Exclude<(typeof MODERATION_ACTIONS)[number], 'delete'>, CommentStatus> = {
  approve: 'approved',
  reject: 'rejected',
  spam: 'spam',
};

export async function moderateComment(
  deps: { comments: Pick<CommentsRepo, 'find' | 'setStatus' | 'remove'>; now: () => Date },
  actor: Pick<AdminIdentity, 'email'>,
  input: { id: string; action: (typeof MODERATION_ACTIONS)[number] },
): Promise<{ ok: boolean; postId?: string }> {
  const found = await deps.comments.find(input.id);
  if (!found) return { ok: false };
  const audit = {
    actorEmail: actor.email,
    action: `comment.${input.action}`,
    entityType: 'comment' as const,
    entityId: input.id,
    diff: { from: found.status, postId: found.postId },
  };
  if (input.action === 'delete') await deps.comments.remove(input.id, audit);
  else await deps.comments.setStatus(input.id, NEXT_STATUS[input.action], deps.now(), audit);
  return { ok: true, postId: found.postId };
}

export async function listCommentsForModeration(deps: { comments: Pick<CommentsRepo, 'listForModeration' | 'countByStatus'> }, status: CommentStatus) {
  const [rows, counts] = await Promise.all([deps.comments.listForModeration(status, 100), deps.comments.countByStatus()]);
  return { rows, counts };
}
