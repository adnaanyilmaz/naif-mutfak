// Fixed diet and allergen lists (labels in messages `Diet.*` / `Allergen.*`) and per-serving nutrition.

export const DIET_TAGS = ['vegetarian', 'vegan', 'gluten_free', 'dairy_free', 'egg_free'] as const;
export type DietTag = (typeof DIET_TAGS)[number];

/** Major allergens (EU / Turkish Food Codex list, shortened to what home recipes use). */
export const ALLERGENS = ['gluten', 'milk', 'egg', 'tree_nuts', 'peanuts', 'sesame', 'soy', 'fish', 'shellfish', 'mustard', 'celery', 'sulphites'] as const;
export type Allergen = (typeof ALLERGENS)[number];

/** Per serving. Energy in kcal, salt in g, the rest in g. */
export const NUTRIENTS = ['calories', 'fat', 'saturatedFat', 'carbs', 'sugar', 'fiber', 'protein', 'salt'] as const;
export type Nutrient = (typeof NUTRIENTS)[number];
export type Nutrition = Partial<Record<Nutrient, number>>;

/** schema.org RestrictedDiet values; tags without an exact equivalent are left out. */
const SCHEMA_DIET: Partial<Record<DietTag, string>> = {
  vegetarian: 'https://schema.org/VegetarianDiet',
  vegan: 'https://schema.org/VeganDiet',
  gluten_free: 'https://schema.org/GlutenFreeDiet',
};

export function schemaDiets(tags: readonly DietTag[]): string[] {
  return tags.flatMap((t) => SCHEMA_DIET[t] ?? []);
}

const SCHEMA_NUTRIENT: Record<Nutrient, string> = {
  calories: 'calories',
  fat: 'fatContent',
  saturatedFat: 'saturatedFatContent',
  carbs: 'carbohydrateContent',
  sugar: 'sugarContent',
  fiber: 'fiberContent',
  protein: 'proteinContent',
  salt: 'sodiumContent',
};

/** schema.org NutritionInformation; salt is converted to sodium (salt ÷ 2.5, in mg). Null when nothing is set. */
export function schemaNutrition(n: Nutrition | null): Record<string, string> | null {
  if (!n) return null;
  const out: Record<string, string> = {};
  for (const key of NUTRIENTS) {
    const v = n[key];
    if (v === undefined) continue;
    if (key === 'calories') out[SCHEMA_NUTRIENT[key]] = `${Math.round(v)} calories`;
    else if (key === 'salt') out[SCHEMA_NUTRIENT[key]] = `${Math.round((v / 2.5) * 1000)} mg`;
    else out[SCHEMA_NUTRIENT[key]] = `${round1(v)} g`;
  }
  return Object.keys(out).length > 0 ? out : null;
}

const round1 = (v: number) => Math.round(v * 10) / 10;
