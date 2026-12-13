import { getLocale, getTranslations } from 'next-intl/server';
import type { RecipeView } from '@/services/content/posts.service';
import { formatIngredientGroups, ingredientLineText, scaleFactor, type RecipeUnit } from '@/services/recipe/scale';
import { LOCALE_META, isLocale } from '@/i18n/config';

export async function PrintableDirections({ recipe, servings, unit }: { recipe: RecipeView; servings: number; unit: RecipeUnit }) {
  const [t, requested] = await Promise.all([getTranslations('Recipe'), getLocale()]);
  const locale = isLocale(requested) ? requested : 'tr';
  const groups = formatIngredientGroups(recipe.ingredients, scaleFactor(servings, recipe.baseServings), locale, unit, t('gramSymbol'));
  const nf = new Intl.NumberFormat(LOCALE_META[locale].intlTag, { numberingSystem: LOCALE_META[locale].numberingSystem });

  return (
    <>
      <p className="mt-5 font-semibold">
        {recipe.yieldUnit ? t('yieldUnit', { count: servings, unit: recipe.yieldUnit }) : t('yield', { count: servings })}
      </p>
      <h2 className="mt-5 text-h3 font-bold">{t('ingredients')}</h2>
      {groups.map((group, index) => (
        <div key={index} className="recipe-group mt-3">
          {group.title && <h3 className="font-semibold">{group.title}</h3>}
          <ul className="list-disc ps-5">
            {group.items.map((item) => <li key={item.id}>{ingredientLineText(item)}</li>)}
          </ul>
        </div>
      ))}
      <h2 className="mt-6 text-h3 font-bold">{t('instructions')}</h2>
      {recipe.instructions.map((section, index) => {
        const offset = recipe.instructions.slice(0, index).reduce((n, group) => n + group.steps.length, 0);
        return (
          <div key={index} className="recipe-group mt-3">
            {section.title && <h3 className="font-semibold">{section.title}</h3>}
            <ol start={offset + 1} className="space-y-2">
              {section.steps.map((step, i) => (
                <li key={step.id}><strong aria-hidden>{nf.format(offset + i + 1)}. </strong>{step.text}</li>
              ))}
            </ol>
          </div>
        );
      })}
    </>
  );
}
