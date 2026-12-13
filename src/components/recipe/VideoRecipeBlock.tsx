import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { featuredIngredients } from '@/services/content/posts.service';
import type { Ingredients } from '@/validators/content';
import { RecipeMeta } from '@/components/blog/RecipeMeta';
import { VideoFacade } from './VideoFacade';

interface VideoRecipeBlockProps {
  youtubeId: string;
  ingredients: Ingredients;
  title: string;
  summary: string | null;
  totalMinutes: number | null;
  difficulty: 'easy' | 'medium' | 'advanced' | null;
  /** Heading level inside the page outline. */
  headingLevel?: 'h2' | 'h3';
  /** Call to action under the summary (link to the recipe card or the article). */
  action: ReactNode;
  id?: string;
}

/**
 * Video recipe block (DESIGN.md › Video Recipe Block): click-to-play player beside a short recipe summary.
 * Stacks on phones (player first), 7/5 columns from `lg`. Fades in gently once on entering the viewport.
 */
export async function VideoRecipeBlock({ ingredients, youtubeId, title, summary, totalMinutes, difficulty, headingLevel = 'h2', action, id }: VideoRecipeBlockProps) {
  const t = await getTranslations('Recipe');
  const Heading = headingLevel;
  const names = featuredIngredients(ingredients);
  return (
    <section
      id={id}
      data-reveal="soft"
      aria-label={t('videoTitle', { title })}
      className="scroll-mt-28 rounded-[2rem] border border-hairline bg-paper p-4 shadow-card md:p-6 lg:grid lg:grid-cols-12 lg:items-center lg:gap-8 print:hidden"
    >
      <div className="lg:col-span-7">
        <VideoFacade youtubeId={youtubeId} title={t('videoTitle', { title })} playLabel={t('playVideo', { title })} />
      </div>
      <div className="mt-5 px-1 lg:col-span-5 lg:mt-0">
        <p className="text-eyebrow font-semibold text-terracotta-deep uppercase arabic:normal-case">{t('videoBadge')}</p>
        <Heading className="mt-2 font-display text-[1.3125rem] leading-tight font-bold">{title}</Heading>
        {summary && <p className="mt-3 line-clamp-3 text-ui text-stone">{summary}</p>}
        <div className="mt-4">
          <RecipeMeta totalMinutes={totalMinutes} difficulty={difficulty} tone="chip" />
        </div>
        {names.length > 0 && (
          <p className="mt-4 text-ui text-stone wrap-anywhere">
            <span className="sr-only">{t('featured')} </span>
            {names.join(' · ')}
          </p>
        )}
        <div className="mt-5">{action}</div>
      </div>
    </section>
  );
}
