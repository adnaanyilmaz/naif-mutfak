import { describe, expect, it } from 'vitest';
import type { SharedForm } from '@/validators/admin/post-form';
import { emptyTranslation, sharedFromForm, translationFromForm } from './post-form';

describe('recipe extras in the editor form', () => {
  it('turns textarea lines into lists and drops blank ones', () => {
    const out = translationFromForm({ ...emptyTranslation('tr'), tips: ' Bir \n\nİki ', equipment: '' }, true);
    expect(out.tips).toEqual(['Bir', 'İki']);
    expect(out.equipment).toEqual([]);
  });

  it('removes empty and repeated related picks', () => {
    const shared: SharedForm = {
      status: 'draft', category: 'ekmekler', isRecipe: true, prepMinutes: '', cookMinutes: '', restMinutes: '', baseServings: '',
      difficulty: '', featuredProductId: '', youtubeUrl: '', videoMode: 'button', dietTags: [], allergens: [],
      nutrition: { calories: '', fat: '', saturatedFat: '', carbs: '', sugar: '', fiber: '', protein: '', salt: '' },
      relatedPostIds: ['a', '', 'a', 'b'],
    };
    expect(sharedFromForm(shared).relatedPostIds).toEqual(['a', 'b']);
  });
});
