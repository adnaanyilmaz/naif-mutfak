import { describe, expect, it } from 'vitest';
import { printQuerySchema } from './recipe-print';

describe('print options', () => {
  it('defaults to the authored recipe and accepts whole servings', () => {
    expect(printQuerySchema.parse({})).toEqual({ u: 'cups' });
    expect(printQuerySchema.parse({ s: '48', u: 'g' })).toEqual({ s: 48, u: 'g' });
  });

  it.each([{ s: '0' }, { s: '49' }, { s: '1.5' }, { s: '1e1' }, { s: ['3'] }, { u: 'kg' }, { u: ['g'] }])(
    'rejects malformed or repeated options %j', (input) => {
      expect(printQuerySchema.safeParse(input).success).toBe(false);
    },
  );
});
