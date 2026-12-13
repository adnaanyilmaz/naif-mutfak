import { describe, expect, it, vi } from 'vitest';
import { legalSettingsSchema } from '@/validators/settings';
import { getLegal, saveLegal } from './legal.service';

const data = { name: ' Test ', address: 'Test address', email: 'test@example.com' };
const deps = (stored: unknown) => ({
  settings: { get: vi.fn(async () => stored), set: vi.fn(async () => undefined) },
});

describe('legal settings', () => {
  it.each([null, {}, { ...data, name: ' ' }, { ...data, address: '' }, { ...data, email: 'broken' }])(
    'hides the whole identity for an absent or invalid document %j', async (stored) => {
      expect(await getLegal(deps(stored))).toBeNull();
    },
  );

  it('accepts optional fields and rejects invalid dates, tax numbers and long addresses', () => {
    expect(legalSettingsSchema.parse(data)).toEqual({ ...data, name: 'Test', updated: '', taxNumber: '', taxOffice: '' });
    for (const change of [{ updated: '2026-02-29' }, { taxNumber: '<>' }, { address: 'x'.repeat(601) }]) {
      expect(legalSettingsSchema.safeParse({ ...data, ...change }).success).toBe(false);
    }
  });

  it('audits only changed field names and validates before writing', async () => {
    const d = deps(data);
    const admin = { email: 'admin@example.com' };
    const input = legalSettingsSchema.parse({ ...data, updated: '2026-03-01', taxNumber: '0123' });
    await expect(saveLegal(d, admin, { ...input, email: '' })).rejects.toThrow();
    expect(d.settings.set).not.toHaveBeenCalled();
    await saveLegal(d, admin, input);
    expect(d.settings.set).toHaveBeenCalledWith('legal', input, {
      actorEmail: admin.email, action: 'settings.legal.update', entityType: 'settings', entityId: 'legal',
      diff: { changed: ['taxNumber', 'updated'] },
    });
    expect(await getLegal(deps(input))).toEqual(input);
  });
});
