import { hasLocale } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import { LOCALE_META } from '@/i18n/config';
import { routing } from '@/i18n/routing';
import { NUTRIENTS } from '@/services/recipe/diet';
import type { RecipeView } from '@/services/content/posts.service';
import { splitDuration } from '@/services/recipe/duration';
import { CookModeButton } from './CookModeButton';
import type { RecipeUnit } from '@/services/recipe/scale';
import { PrintableDirections } from './PrintableDirections';
import { RecipeCardInteractive } from './RecipeCardInteractive';

const DIFFICULTY_KEY = {
  easy: 'difficultyEasy',
  medium: 'difficultyMedium',
  advanced: 'difficultyAdvanced',
} as const;

export async function RecipeCard({
  recipe,
  slug,
  print,
  showTimers,
  showCookMode,
  showDiet,
  showNutrition,
}: {
  recipe: RecipeView;
  slug: string;
  print?: { servings: number; unit: RecipeUnit };
  showTimers: boolean;
  showCookMode: boolean;
  showDiet: boolean;
  showNutrition: boolean;
}) {
  const [t, td, ta, tn] = await Promise.all([getTranslations('Recipe'), getTranslations('Diet'), getTranslations('Allergen'), getTranslations('Nutrient')]);
  const locale = await getLocale();
  const nf = new Intl.NumberFormat(LOCALE_META[hasLocale(routing.locales, locale) ? locale : routing.defaultLocale].intlTag, { maximumFractionDigits: 1 });

  const Heading = print ? 'h1' : 'h2';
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
          <Heading id="recipe-title" className="mt-1 font-display text-h2 font-extrabold">
            {recipe.title}
          </Heading>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {!print && recipe.video && (
            <a
              href="#video"
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-pill bg-terracotta px-4 text-ui font-semibold text-on-accent transition-colors duration-200 ease-editorial hover:bg-terracotta-deep print:hidden"
            >
              <span aria-hidden>▶</span>
              {t('watchVideo')}
            </a>
          )}
        </div>
      </div>

      {showCookMode && <CookModeButton />}

      <dl className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
        {meta.map((m) => (
          <div key={m.label} className="rounded-2xl bg-linen px-4 py-3 print:bg-transparent print:px-0">
            <dt className="text-[0.75rem] font-medium text-muted">{m.label}</dt>
            <dd className="mt-0.5 text-ui font-bold tabular-nums">{m.value}</dd>
          </div>
        ))}
      </dl>

      {showDiet && (recipe.dietTags.length > 0 || recipe.allergens.length > 0) && (
        <div className="mt-6 space-y-3">
          {recipe.dietTags.length > 0 && (
            <ul aria-label={t('dietLabel')} className="flex flex-wrap gap-2">
              {recipe.dietTags.map((d) => (
                <li key={d} className="inline-flex min-h-8 items-center gap-1.5 rounded-pill bg-olive-tint px-3 text-[0.8125rem] font-semibold text-olive">
                  <span aria-hidden>✓</span>
                  {td(d)}
                </li>
              ))}
            </ul>
          )}
          {recipe.allergens.length > 0 && (
            <p className="text-ui">
              <strong className="font-semibold">{t('contains')}</strong> {recipe.allergens.map((a) => ta(a)).join(', ')}
            </p>
          )}
        </div>
      )}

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

      {print ? (
        <PrintableDirections recipe={recipe} {...print} />
      ) : (
        <RecipeCardInteractive
          slug={slug}
          postId={recipe.postId}
          baseServings={recipe.baseServings}
          ingredients={recipe.ingredients}
          instructions={recipe.instructions}
          stepImageUrls={recipe.stepImageUrls}
          showTimers={showTimers}
          yieldUnit={recipe.yieldUnit}
        />
      )}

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

      {showNutrition && recipe.nutrition && (
        <div className="recipe-group mt-8">
          <h3 className="font-display text-h3 font-extrabold">{t('nutrition')}</h3>
          <p className="mt-1 text-[0.8125rem] text-muted">{t('nutritionNote')}</p>
          <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {NUTRIENTS.flatMap((n) => {
              const v = recipe.nutrition?.[n];
              if (v === undefined) return [];
              return [
                <div key={n} className="rounded-2xl bg-linen px-4 py-3 print:bg-transparent print:px-0">
                  <dt className="text-[0.75rem] font-medium text-muted">{tn(n)}</dt>
                  <dd className="mt-0.5 text-ui font-bold tabular-nums">{t(n === 'calories' ? 'kcal' : 'grams', { value: nf.format(v) })}</dd>
                </div>,
              ];
            })}
          </dl>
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
