import { hasLocale } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import { EditorialImage } from '@/components/media/EditorialImage';
import { getCategoryLabeler } from '@/i18n/category-label';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import type { PostCardView } from '@/services/content/posts.service';
import { RecipeMeta } from './RecipeMeta';

interface StoryCardProps {
  post: PostCardView;
  size?: 'feature' | 'default' | 'compact';
  priority?: boolean;
}

export async function StoryCard({ post, size = 'default', priority = false }: StoryCardProps) {
  const requested = await getLocale();
  const label = await getCategoryLabeler(hasLocale(routing.locales, requested) ? requested : routing.defaultLocale);
  const href = `/blog/${post.slug}`;
  const category = label(post.category);

  if (size === 'feature') {
    // Full-bleed image card with the title over a gradient (home hero).
    return (
      <article className="group relative">
        <EditorialImage src={post.imageUrl} alt={post.imageAlt} aspect="aspect-[4/5] sm:aspect-[5/4] lg:aspect-[4/5]" category={post.category} priority zoom radius="rounded-[2rem]" />
        <div className="pointer-events-none absolute inset-0 rounded-[2rem] bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
          {category && <span className="inline-flex rounded-pill bg-paper/90 px-3 py-1 text-[0.75rem] font-semibold text-charcoal backdrop-blur">{category}</span>}
          <h2 className="mt-3 font-display text-h2 font-extrabold text-white">
            <Link href={href} className="after:absolute after:inset-0 after:rounded-[2rem] focus-visible:outline-none">
              {post.title}
            </Link>
          </h2>
          <div className="mt-3">
            <RecipeMeta totalMinutes={post.totalMinutes} difficulty={post.difficulty} tone="inverted" />
          </div>
        </div>
      </article>
    );
  }

  if (size === 'compact') {
    return (
      <article className="group relative grid grid-cols-[5.5rem_1fr] items-center gap-4">
        <EditorialImage src={post.imageUrl} alt={post.imageAlt} aspect="aspect-square" category={post.category} zoom radius="rounded-2xl" />
        <div>
          {category && <p className="text-[0.75rem] font-semibold text-terracotta-deep">{category}</p>}
          <h3 className="mt-1 font-display text-[1.0625rem] leading-snug font-bold">
            <Link href={href} className="after:absolute after:inset-0 group-hover:text-terracotta-deep">
              {post.title}
            </Link>
          </h3>
        </div>
      </article>
    );
  }

  // Recipe card (DESIGN.md › Listing Cards). The <article> is the fade-up target; the inner card lifts on hover,
  // so the reveal animation (which holds `transform` with fill: forwards) never fights the hover transform.
  const t = await getTranslations('Recipe');
  return (
    <article data-reveal className="h-full">
      <div className="group lift-shadow flex h-full flex-col rounded-[1.25rem] border border-hairline bg-paper p-2 shadow-card transition-transform duration-200 ease-editorial hover:after:opacity-100 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-3 has-[a:focus-visible]:outline-terracotta motion-safe:hover:-translate-y-1">
        <div className="relative">
          <EditorialImage src={post.imageUrl} alt={post.imageAlt} aspect="aspect-[4/3]" category={post.category} priority={priority} zoom radius="rounded-2xl" />
          {category && (
            <span className="absolute start-3 top-3 rounded-pill bg-paper px-3 py-1.5 text-[0.75rem] leading-none font-semibold text-charcoal shadow-card">
              {category}
            </span>
          )}
          {post.videoId && (
            <span className="absolute end-3 bottom-3 flex size-8 items-center justify-center rounded-pill bg-black/65 text-[0.75rem] text-white">
              <span aria-hidden className="ms-0.5 rtl:-scale-x-100">
                ▶
              </span>
              <span className="sr-only">{t('videoBadge')}</span>
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-2 px-2 pt-3 pb-3">
          <RecipeMeta totalMinutes={post.totalMinutes} difficulty={post.difficulty} tone="chip" />
          <h3 className="line-clamp-2 font-display text-[1.125rem] leading-snug font-bold transition-colors duration-200 group-hover:text-terracotta-deep">
            <Link href={href} className="after:absolute after:inset-0 after:rounded-[1.25rem] focus-visible:outline-none">
              {post.title}
            </Link>
          </h3>
          {post.dek && <p className="line-clamp-2 text-[0.875rem] leading-normal text-muted">{post.dek}</p>}
        </div>
      </div>
    </article>
  );
}
