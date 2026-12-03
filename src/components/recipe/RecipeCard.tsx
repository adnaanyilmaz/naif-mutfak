import { getTranslations } from 'next-intl/server';
import type { RecipeView } from '@/services/content/posts.service';
import { splitDuration } from '@/services/recipe/duration';
import { CookModeButton } from './CookModeButton';
import { PrintButton } from './PrintButton';
import { RecipeCardInteractive } from './RecipeCardInteractive';

const DIFFICULTY_KEY = {
  easy: 'difficultyEasy',
  medium: 'difficultyMedium',
  advanced: 'difficultyAdvanced',
} as const;

export async function RecipeCard({ recipe, showTimers, showCookMode }: { recipe: RecipeView; showTimers: boolean; showCookMode: boolean }) {
  const t = await getTranslations('Recipe');

  const duration = (minutes: number) => {
    const { h, m } = splitDuration(minutes);
    if (h === 0) return t('durationM', { m });
    return m === 0 ? t('durationH', { h }) : t('durationHM', { h, m });
  };

  const meta: { label: string; value: string }[] = [];
  if (recipe.prepMinutes !== null) meta.push({ label: t('prep'), value: duration(recipe.prepMinutes) });
  if (recipe.cookMinutes !== null) meta.push({ label: t('cook'), value: duration(recipe.cookMinutes) });
  if (recipe.restMinutes) meta.push({ label: t('rest'), value: duration(recipe.restMinutes) });
  if (recipe.totalMinutes !== null) meta.push({ label: t('total'), value: duration(recipe.totalMinutes) });
  if (recipe.difficulty) meta.push({ label: t('difficulty'), value: t(DIFFICULTY_KEY[recipe.difficulty]) });

  return (
    <section
      id="recipe"
      aria-labelledby="recipe-title"
      className="recipe-card mx-auto mt-16 w-full max-w-[min(100%,48rem)] scroll-mt-28 rounded-[2rem] border border-hairline bg-paper p-5 shadow-card sm:p-8 md:p-10 print:mt-0 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[0.8125rem] font-semibold text-terracotta-deep">{t('eyebrow')}</p>
          <h2 id="recipe-title" className="mt-1 font-display text-h2 font-extrabold">
            {recipe.title}
          </h2>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {recipe.video && (
            <a
              href="#video"
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-pill bg-terracotta px-4 text-ui font-semibold text-on-accent transition-colors duration-200 ease-editorial hover:bg-terracotta-deep print:hidden"
            >
              <span aria-hidden>▶</span>
              {t('watchVideo')}
            </a>
          )}
          {showCookMode && <CookModeButton label={t('cookMode')} />}
          <PrintButton label={t('print')} />
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
        {meta.map((m) => (
          <div key={m.label} className="rounded-2xl bg-linen px-4 py-3 print:bg-transparent print:px-0">
            <dt className="text-[0.75rem] font-medium text-muted">{m.label}</dt>
            <dd className="mt-0.5 text-ui font-bold tabular-nums">{m.value}</dd>
          </div>
        ))}
      </dl>

      {recipe.equipment.length > 0 && (
        <div className="recipe-group mt-8">
          <h3 className="font-display text-h3 font-extrabold">{t('equipment')}</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {recipe.equipment.map((item, i) => (
              <li key={i} className="rounded-pill bg-linen px-3 py-1.5 text-ui print:bg-transparent print:px-0">
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      <RecipeCardInteractive
        postId={recipe.postId}
        baseServings={recipe.baseServings}
        ingredients={recipe.ingredients}
        instructions={recipe.instructions}
        stepImageUrls={recipe.stepImageUrls}
        showTimers={showTimers}
        yieldUnit={recipe.yieldUnit}
      />

      {recipe.tips.length > 0 && (
        <div className="recipe-group mt-10 rounded-2xl bg-olive-tint p-5 print:bg-transparent print:p-0">
          <h3 className="font-display text-h3 font-extrabold">{t('tips')}</h3>
          <ul className="mt-3 list-disc space-y-2 ps-5 text-[1.0625rem] leading-relaxed marker:text-terracotta">
            {recipe.tips.map((tip, i) => (
              <li key={i}>{tip}</li>
            ))}
          </ul>
        </div>
      )}

      {(recipe.storageNote || recipe.servingNote) && (
        <dl className="recipe-group mt-8 grid gap-4 sm:grid-cols-2">
          {recipe.storageNote && (
            <div className="rounded-2xl border border-hairline p-4">
              <dt className="font-display font-bold">{t('storage')}</dt>
              <dd className="mt-1 whitespace-pre-line text-stone">{recipe.storageNote}</dd>
            </div>
          )}
          {recipe.servingNote && (
            <div className="rounded-2xl border border-hairline p-4">
              <dt className="font-display font-bold">{t('serving')}</dt>
              <dd className="mt-1 whitespace-pre-line text-stone">{recipe.servingNote}</dd>
            </div>
          )}
        </dl>
      )}
    </section>
  );
}
