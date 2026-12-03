'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { recipePageDeps } from '@/services/container';
import { saveRecipePageSettings } from '@/services/settings/recipe-page.service';
import { RECIPE_PAGE_SECTIONS, recipePageSettingsSchema } from '@/validators/settings';
import { requireAdmin } from '../_server/require-admin';

export async function saveRecipePageAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  // Unchecked checkboxes are absent from the form data.
  const parsed = recipePageSettingsSchema.safeParse(Object.fromEntries(RECIPE_PAGE_SECTIONS.map((k) => [k, formData.get(k) === 'on'])));
  if (!parsed.success) return;
  await saveRecipePageSettings(recipePageDeps(), admin, parsed.data);
  revalidatePath('/', 'layout');
  redirect('/admin/recipe-page?saved=1');
}
