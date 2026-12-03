import { getFormatter, getTranslations } from 'next-intl/server';
import { LOCALE_META } from '@/i18n/config';
import type { CommentsView } from '@/services/community/comments.service';
import type { Locale } from '@/validators/content';
import { CommentForm } from './CommentForm';
import { Stars } from './Stars';

interface CommentsSectionProps {
  postId: string;
  locale: Locale;
  view: CommentsView;
  ratings: boolean;
  siteKey: string | null;
}

export async function CommentsSection({ postId, locale, view, ratings, siteKey }: CommentsSectionProps) {
  const [t, format] = await Promise.all([getTranslations('Comments'), getFormatter()]);
  const numbering = LOCALE_META[locale].numberingSystem;
  return (
    <section id="comments" aria-labelledby="comments-title" className="mx-auto mt-16 max-w-content scroll-mt-24 px-4 sm:px-6 print:hidden">
      <h2 id="comments-title" className="font-display text-h2 font-extrabold">
        {t('title')}
      </h2>
      {ratings && view.summary.count > 0 && (
        <p className="mt-2 flex items-center gap-2 text-ui text-stone">
          <Stars value={view.summary.average} />
          {t('summary', { average: format.number(view.summary.average, { maximumFractionDigits: 1, numberingSystem: numbering }), count: view.summary.count })}
        </p>
      )}
      {view.comments.length === 0 ? (
        <p className="mt-4 text-stone">{t('empty')}</p>
      ) : (
        <ol className="mt-6 space-y-4">
          {view.comments.map((c) => (
            <li key={c.id} className="rounded-2xl border border-hairline p-4">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-semibold">{c.name}</span>
                {ratings && c.rating !== null && (
                  <>
                    <Stars value={c.rating} className="text-[0.875rem]" />
                    <span className="sr-only">{t('stars', { count: c.rating })}</span>
                  </>
                )}
                <time dateTime={c.createdAt} className="text-[0.8125rem] text-muted">
                  {format.dateTime(new Date(c.createdAt), { dateStyle: 'medium', numberingSystem: numbering })}
                </time>
              </p>
              {/* Plain text only: React escapes it; line breaks are kept with CSS. */}
              <p className="mt-2 whitespace-pre-line text-stone">{c.body}</p>
            </li>
          ))}
        </ol>
      )}
      <CommentForm postId={postId} ratings={ratings} siteKey={siteKey} />
    </section>
  );
}
