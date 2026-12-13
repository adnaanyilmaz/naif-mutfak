import { describe, expect, it, vi } from 'vitest';
import type { CommentsRepo, NewComment } from '@/repositories/comments';
import { commentInputSchema } from '@/validators/comments';
import { getCommentsView, moderateComment, submitComment, type SubmitDeps } from './comments.service';

const POST = '11111111-1111-4111-8111-111111111111';
const NOW = new Date('2026-12-03T10:00:00Z');

function repo(): CommentsRepo & { inserted: NewComment[] } {
  const inserted: NewComment[] = [];
  return {
    inserted,
    insert: vi.fn(async (c: NewComment) => void inserted.push(c)),
    listApproved: vi.fn(async () => [{ id: 'c1', authorName: 'Ayşe', body: 'Harika', rating: 5, createdAt: NOW }]),
    ratingSummary: vi.fn(async () => ({ average: 4.25, count: 4 })),
    listForModeration: vi.fn(async () => []),
    countByStatus: vi.fn(async () => ({ pending: 1, approved: 0, rejected: 0, spam: 0 })),
    find: vi.fn(async () => ({ id: 'c1', postId: POST, status: 'pending' as const })),
    setStatus: vi.fn(async () => undefined),
    remove: vi.fn(async () => undefined),
  };
}

function deps(over: Partial<SubmitDeps> = {}): SubmitDeps & { comments: ReturnType<typeof repo> } {
  return {
    comments: repo(),
    postExists: async () => true,
    captcha: null,
    limiter: { allow: async () => true },
    ratingsEnabled: true,
    now: () => NOW,
    newId: () => '22222222-2222-4222-8222-222222222222',
    ...over,
  } as SubmitDeps & { comments: ReturnType<typeof repo> };
}

const input = (over: Record<string, unknown> = {}) =>
  commentInputSchema.parse({ postId: POST, locale: 'tr', name: ' Ayşe ', body: 'Çok güzel oldu,\n\n\n\nteşekkürler!', rating: 5, ...over });

describe('submitComment', () => {
  it('stores a cleaned, pending comment', async () => {
    const d = deps();
    expect(await submitComment(d, input(), 'k')).toEqual({ ok: true });
    expect(d.comments.inserted[0]).toMatchObject({ postId: POST, locale: 'tr', authorName: 'Ayşe', body: 'Çok güzel oldu,\n\nteşekkürler!', rating: 5, status: 'pending' });
  });

  it('silently drops honeypot submissions', async () => {
    const d = deps();
    expect(await submitComment(d, input({ website: 'http://spam' }), 'k')).toEqual({ ok: true });
    expect(d.comments.inserted).toHaveLength(0);
  });

  it('marks link-heavy comments as spam without publishing them', async () => {
    const d = deps();
    await submitComment(d, input({ body: 'x http://a.com http://b.com http://c.com' }), 'k');
    expect(d.comments.inserted[0]?.status).toBe('spam');
  });

  it('enforces rate limit, captcha and an existing published post', async () => {
    expect(await submitComment(deps({ limiter: { allow: async () => false } }), input(), 'k')).toEqual({ ok: false, error: 'rate_limited' });
    expect(await submitComment(deps({ captcha: async () => false }), input({ token: 'bad' }), 'k')).toEqual({ ok: false, error: 'captcha' });
    expect(await submitComment(deps({ postExists: async () => false }), input(), 'k')).toEqual({ ok: false, error: 'not_found' });
  });

  it('drops the rating when ratings are switched off', async () => {
    const d = deps({ ratingsEnabled: false });
    await submitComment(d, input(), 'k');
    expect(d.comments.inserted[0]?.rating).toBeNull();
  });
});

describe('getCommentsView', () => {
  it('returns approved comments and a rounded summary', async () => {
    const comments = repo();
    const view = await getCommentsView({ comments }, POST, 'tr', { average: 4.32, count: 4 });
    expect(comments.ratingSummary).not.toHaveBeenCalled();
    expect(view.summary).toEqual({ average: 4.3, count: 4 });
    expect(view.comments[0]).toEqual({ id: 'c1', name: 'Ayşe', body: 'Harika', rating: 5, createdAt: NOW.toISOString() });
  });
});

describe('moderateComment', () => {
  it('changes status with an audit entry, or deletes', async () => {
    const comments = repo();
    await moderateComment({ comments, now: () => NOW }, { email: 'a@b.c' }, { id: 'c1', action: 'approve' });
    expect(comments.setStatus).toHaveBeenCalledWith('c1', 'approved', NOW, expect.objectContaining({ action: 'comment.approve', entityId: 'c1' }));
    await moderateComment({ comments, now: () => NOW }, { email: 'a@b.c' }, { id: 'c1', action: 'delete' });
    expect(comments.remove).toHaveBeenCalled();
  });
});
