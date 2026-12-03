import type { SiteSettingsRepo } from '@/repositories/site-settings';
import type { AdminIdentity } from '@/services/admin/auth.service';
import { DEFAULT_RECIPE_PAGE_SETTINGS, RECIPE_PAGE_SECTIONS, recipePageSettingsSchema, type RecipePageSettings } from '@/validators/settings';

export interface RecipePageDeps {
  settings: SiteSettingsRepo;
}

/** Never throws for bad stored data: recipe pages must render. Unset sections are shown. */
export async function getRecipePageSettings(deps: RecipePageDeps): Promise<RecipePageSettings> {
  const parsed = recipePageSettingsSchema.safeParse(await deps.settings.get('recipe_page'));
  return parsed.success ? parsed.data : DEFAULT_RECIPE_PAGE_SETTINGS;
}

export async function saveRecipePageSettings(deps: RecipePageDeps, admin: Pick<AdminIdentity, 'email'>, input: RecipePageSettings): Promise<void> {
  const value = recipePageSettingsSchema.parse(input);
  await deps.settings.set('recipe_page', value, {
    actorEmail: admin.email,
    action: 'settings.recipe_page.update',
    entityType: 'settings',
    entityId: 'recipe_page',
    diff: { hidden: RECIPE_PAGE_SECTIONS.filter((k) => !value[k]) },
  });
}
