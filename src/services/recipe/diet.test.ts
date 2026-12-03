import { describe, expect, it } from 'vitest';
import { schemaDiets, schemaNutrition } from './diet';

describe('schema.org diet and nutrition', () => {
  it('maps only tags with an exact schema.org diet', () => {
    expect(schemaDiets(['vegan', 'dairy_free', 'gluten_free'])).toEqual(['https://schema.org/VeganDiet', 'https://schema.org/GlutenFreeDiet']);
  });

  it('formats nutrients with units and converts salt to sodium', () => {
    expect(schemaNutrition({ calories: 251.6, protein: 8.04, salt: 1.25 })).toEqual({
      calories: '252 calories',
      proteinContent: '8 g',
      sodiumContent: '500 mg',
    });
  });

  it('is null when nothing is set', () => {
    expect(schemaNutrition(null)).toBeNull();
    expect(schemaNutrition({})).toBeNull();
  });
});
