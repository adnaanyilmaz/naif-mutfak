import { getTranslations } from 'next-intl/server';
import type { AuthorView } from '@/services/settings/author.service';

export async function AuthorBox({ author }: { author: AuthorView }) {
  const t = await getTranslations('Author');
  return (
    <aside aria-label={t('label')} className="mx-auto mt-12 flex max-w-content gap-4 px-4 sm:px-6 print:hidden">
      <div className="flex w-full items-start gap-4 rounded-[1.5rem] bg-linen p-5">
        {author.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- pre-sized by Image Transformations
          <img src={author.photoUrl} alt="" width={64} height={64} loading="lazy" className="size-16 shrink-0 rounded-full object-cover" />
        ) : (
          <span aria-hidden className="flex size-16 shrink-0 items-center justify-center rounded-full bg-terracotta-tint font-display text-h3 font-extrabold text-terracotta-deep">
            {author.name.slice(0, 1)}
          </span>
        )}
        <div>
          <p className="text-[0.8125rem] font-semibold text-muted">{t('label')}</p>
          <p className="font-display text-[1.125rem] font-bold">{author.name}</p>
          {author.bio && <p className="mt-1 whitespace-pre-line text-stone">{author.bio}</p>}
        </div>
      </div>
    </aside>
  );
}
