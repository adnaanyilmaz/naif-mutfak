import Link from 'next/link';
import { getFormatter, getTranslations } from 'next-intl/server';
import { AdminPageHeader, EmptyState } from '@/components/admin/AdminPage';
import { Stars } from '@/components/community/Stars';
import { ADMIN_LOCALE } from '@/i18n/config';
import { commentsDeps } from '@/services/container';
import { listCommentsForModeration } from '@/services/community/comments.service';
import { COMMENT_STATUSES, commentListQuerySchema, type MODERATION_ACTIONS } from '@/validators/comments';
import { requireAdmin } from '../_server/require-admin';
import { moderateCommentAction } from './actions';

const ACTIONS_FOR = {
  pending: ['approve', 'reject', 'spam', 'delete'],
  approved: ['reject', 'delete'],
  rejected: ['approve', 'delete'],
  spam: ['approve', 'delete'],
} as const satisfies Record<(typeof COMMENT_STATUSES)[number], readonly (typeof MODERATION_ACTIONS)[number][]>;

export default async function AdminCommentsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const { status } = commentListQuerySchema.parse(await searchParams);
  const [{ rows, counts }, t, format] = await Promise.all([
    listCommentsForModeration(commentsDeps(), status),
    getTranslations({ locale: ADMIN_LOCALE, namespace: 'Admin' }),
    getFormatter({ locale: ADMIN_LOCALE }),
  ]);

  return (
    <div className="mx-auto max-w-wide space-y-6">
      <AdminPageHeader title={t('comments.title')} subtitle={t('comments.subtitle')} />
      <nav aria-label={t('comments.filter')} className="scrollbar-none flex gap-1 overflow-x-auto rounded-pill bg-linen p-1">
        {COMMENT_STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/comments?status=${s}`}
            aria-current={s === status ? 'page' : undefined}
            className={`inline-flex min-h-10 items-center gap-2 rounded-pill px-4 text-[0.875rem] font-semibold whitespace-nowrap ${s === status ? 'bg-white text-charcoal shadow-[0_1px_3px_rgb(0_0_0/0.1)]' : 'text-stone hover:text-charcoal'}`}
          >
            {t(`comments.status.${s}`)}
            <span className="rounded-pill bg-paper px-2 text-[0.75rem] tabular-nums">{format.number(counts[s])}</span>
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <EmptyState title={t('comments.emptyTitle')} body={t('comments.emptyBody')} />
      ) : (
        <ul className="space-y-3">
          {rows.map((c) => (
            <li key={c.id} className="rounded-2xl border border-hairline bg-white p-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.875rem]">
                <span className="font-semibold">{c.authorName}</span>
                <span className="rounded-md bg-linen px-1.5 py-0.5 text-[0.6875rem] font-bold uppercase">{c.locale}</span>
                {c.rating !== null && (
                  <span className="inline-flex items-center gap-1">
                    <Stars value={c.rating} />
                    <span className="sr-only">{c.rating}/5</span>
                  </span>
                )}
                <span className="text-muted">{format.dateTime(c.createdAt, { dateStyle: 'medium', timeStyle: 'short' })}</span>
                <Link href={`/admin/posts/${c.postId}`} className="ms-auto font-medium text-terracotta hover:underline">
                  {c.postTitle ?? t('comments.unknownPost')}
                </Link>
              </div>
              <p dir="auto" className="mt-2 whitespace-pre-line text-stone">
                {c.body}
              </p>
              <form action={moderateCommentAction} className="mt-3 flex flex-wrap gap-2">
                <input type="hidden" name="id" value={c.id} />
                {ACTIONS_FOR[status].map((a) => (
                  <button
                    key={a}
                    type="submit"
                    name="action"
                    value={a}
                    className={`inline-flex min-h-10 items-center rounded-pill border px-4 text-[0.875rem] font-semibold ${
                      a === 'approve' ? 'border-olive bg-olive-tint text-olive' : a === 'delete' ? 'border-hairline text-danger hover:bg-linen' : 'border-hairline hover:bg-linen'
                    }`}
                  >
                    {t(`comments.actions.${a}`)}
                  </button>
                ))}
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
