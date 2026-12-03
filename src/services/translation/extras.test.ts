import { describe, expect, it } from 'vitest';
import { runChecks } from './checks';
import { contentHash } from './content-hash';
import { enPayload, trSource } from './fixtures';
import { mergePayload, toPayload } from './payload';

const source = { ...trSource, yieldUnit: 'dilim', tips: ['180°C ısıtın.'], equipment: ['Döküm tencere'], storageNote: '2 gün saklanır.' };

describe('translating tips, equipment and notes', () => {
  it('sends them to the model and merges the answer', () => {
    expect(toPayload(source)).toMatchObject({ yieldUnit: 'dilim', tips: ['180°C ısıtın.'], storageNote: '2 gün saklanır.', servingNote: null });
    const { content } = mergePayload(source, enPayload({ yieldUnit: 'slices', tips: ['Heat to 180°C.'], equipment: ['Dutch oven'], storageNote: 'Keeps 2 days.' }));
    expect(content).toMatchObject({ yieldUnit: 'slices', tips: ['Heat to 180°C.'], equipment: ['Dutch oven'], storageNote: 'Keeps 2 days.', servingNote: null });
  });

  it('keeps the source line and reports it when the model drops one', () => {
    const { content, checks } = mergePayload(source, enPayload());
    expect(content.tips).toEqual(['180°C ısıtın.']);
    expect(checks).toContainEqual({ code: 'missing_item', field: 'tips.0' });
  });

  it('flags changed numbers in notes', () => {
    expect(runChecks(source, { ...source, locale: 'en', storageNote: 'Keeps 3 days.' })).toContainEqual({ code: 'numbers', field: 'storageNote' });
  });

  it('leaves hashes of translations without the new fields unchanged', async () => {
    const plain = await contentHash(trSource);
    expect(await contentHash({ ...trSource, tips: [], yieldUnit: null })).toBe(plain);
    expect(await contentHash(source)).not.toBe(plain);
  });
});
