import { describe, expect, it } from 'vitest';
import { savePostInputSchema } from '@/validators/admin/post';
import type { SharedForm } from '@/validators/admin/post-form';
import { sharedFromForm } from './post-form';

const empty = { calories: '', fat: '', saturatedFat: '', carbs: '', sugar: '', fiber: '', protein: '', salt: '' };
const shared: SharedForm = {
  status: 'draft', category: 'ekmekler', isRecipe: true, prepMinutes: '', cookMinutes: '', restMinutes: '', baseServings: '',
  difficulty: '', featuredProductId: '', youtubeUrl: '', videoMode: 'button', relatedPostIds: [],
  dietTags: ['vegan', 'vegan'], allergens: ['gluten'],
  nutrition: { ...empty, calories: '250', carbs: '30,5' },
};

describe('diet and nutrition in the editor form', () => {
  it('dedupes tags and keeps only the nutrients that were filled', () => {
    expect(sharedFromForm(shared)).toMatchObject({ dietTags: ['vegan'], allergens: ['gluten'], nutrition: { calories: 250, carbs: 30.5 } });
  });

  it('stores no nutrition when every field is empty', () => {
    expect(sharedFromForm({ ...shared, nutrition: empty }).nutrition).toBeNull();
  });

  it('rejects negative values', () => {
    const post = sharedFromForm({ ...shared, nutrition: { ...empty, calories: '-5' } });
    const parsed = savePostInputSchema.safeParse({ postId: '11111111-1111-4111-8111-111111111111', expectedUpdatedAt: 1, post, translations: [] });
    expect(parsed.success).toBe(false);
  });
});
