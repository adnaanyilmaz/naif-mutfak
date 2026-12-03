import { cache } from 'react';
import { recipePageDeps } from '@/services/container';
import { getRecipePageSettings } from '@/services/settings/recipe-page.service';

/** Memoized per request: header, search, favourites and recipe pages share one D1 read. */
export const loadRecipePageSettings = cache(() => getRecipePageSettings(recipePageDeps()));
