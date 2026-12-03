import { and, avg, count, desc, eq, isNotNull } from 'drizzle-orm';
import { comments, postTranslations } from '@/db/schema';
import type { Db } from '@/lib/cloudflare/db';
import type { CommentStatus } from '@/validators/comments';
import type { Locale } from '@/validators/content';
import { auditInsert, type AuditEntry } from './audit';

export interface NewComment {
  id: string;
  postId: string;
  locale: Locale;
  authorName: string;
  body: string;
  rating: number | null;
  status: CommentStatus;
  createdAt: Date;
}

export interface PublicComment {
  id: string;
  authorName: string;
  body: string;
  rating: number | null;
  createdAt: Date;
}

export interface ModerationComment extends PublicComment {
  postId: string;
  locale: Locale;
  status: CommentStatus;
  /** Turkish title of the recipe, else the comment's own locale title. */
  postTitle: string | null;
}

export interface CommentsRepo {
  insert(c: NewComment): Promise<void>;
  /** Approved comments of a post in one language, newest first. */
  listApproved(postId: string, locale: Locale, limit: number): Promise<PublicComment[]>;
  /** Approved ratings across all languages. */
  ratingSummary(postId: string): Promise<{ average: number; count: number }>;
  listForModeration(status: CommentStatus, limit: number): Promise<ModerationComment[]>;
  countByStatus(): Promise<Record<CommentStatus, number>>;
  find(id: string): Promise<{ id: string; postId: string; status: CommentStatus } | null>;
  setStatus(id: string, status: CommentStatus, at: Date, audit: AuditEntry): Promise<void>;
  remove(id: string, audit: AuditEntry): Promise<void>;
}

const publicColumns = {
  id: comments.id,
  authorName: comments.authorName,
  body: comments.body,
  rating: comments.rating,
  createdAt: comments.createdAt,
};

export function createCommentsRepo(db: Db): CommentsRepo {
  return {
    async insert(c) {
      await db.insert(comments).values(c);
    },

    async listApproved(postId, locale, limit) {
      return db
        .select(publicColumns)
        .from(comments)
        .where(and(eq(comments.postId, postId), eq(comments.locale, locale), eq(comments.status, 'approved')))
        .orderBy(desc(comments.createdAt))
        .limit(limit);
    },

    async ratingSummary(postId) {
      const [row] = await db
        .select({ average: avg(comments.rating), count: count() })
        .from(comments)
        .where(and(eq(comments.postId, postId), eq(comments.status, 'approved'), isNotNull(comments.rating)));
      return { average: row?.average ? Number(row.average) : 0, count: row?.count ?? 0 };
    },

    async listForModeration(status, limit) {
      const rows = await db
        .select({ ...publicColumns, postId: comments.postId, locale: comments.locale, status: comments.status, postTitle: postTranslations.title })
        .from(comments)
        .leftJoin(postTranslations, and(eq(postTranslations.postId, comments.postId), eq(postTranslations.locale, 'tr')))
        .where(eq(comments.status, status))
        .orderBy(desc(comments.createdAt))
        .limit(limit);
      return rows;
    },

    async countByStatus() {
      const rows = await db.select({ status: comments.status, n: count() }).from(comments).groupBy(comments.status);
      const out: Record<CommentStatus, number> = { pending: 0, approved: 0, rejected: 0, spam: 0 };
      for (const r of rows) out[r.status] = r.n;
      return out;
    },

    async find(id) {
      const [row] = await db.select({ id: comments.id, postId: comments.postId, status: comments.status }).from(comments).where(eq(comments.id, id)).limit(1);
      return row ?? null;
    },

    async setStatus(id, status, at, audit) {
      await db.batch([db.update(comments).set({ status, moderatedAt: at }).where(eq(comments.id, id)), auditInsert(db, audit)]);
    },

    async remove(id, audit) {
      await db.batch([db.delete(comments).where(eq(comments.id, id)), auditInsert(db, audit)]);
    },
  };
}
