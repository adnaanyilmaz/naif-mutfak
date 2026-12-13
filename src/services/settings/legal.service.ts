import type { SiteSettingsRepo } from '@/repositories/site-settings';
import type { AdminIdentity } from '@/services/admin/auth.service';
import { legalSettingsSchema, type LegalSettings } from '@/validators/settings';

export interface LegalDeps {
  settings: SiteSettingsRepo;
}

/** A partial or corrupt document is a draft. Never publish individual fields from it. */
export async function getLegal({ settings }: LegalDeps): Promise<LegalSettings | null> {
  const parsed = legalSettingsSchema.safeParse(await settings.get('legal'));
  return parsed.success ? parsed.data : null;
}

export async function saveLegal(deps: LegalDeps, admin: Pick<AdminIdentity, 'email'>, input: LegalSettings) {
  const next = legalSettingsSchema.parse(input);
  const previous = await getLegal(deps);
  const changed = legalSettingsSchema.keyof().options.filter((key) => previous?.[key] !== next[key]);
  await deps.settings.set('legal', next, {
    actorEmail: admin.email,
    action: 'settings.legal.update',
    entityType: 'settings',
    entityId: 'legal',
    diff: { changed },
  });
}
