import type { SiteSettingsRepo } from '@/repositories/site-settings';
import type { AdminIdentity } from '@/services/admin/auth.service';
import { storeSettingsSchema } from '@/validators/settings';

export interface StoreSettingsDeps {
  settings: SiteSettingsRepo;
}

/** The e-book storefront is closed until an admin opens it; a missing or malformed row also means closed. */
export async function isEbookStoreOpen(deps: StoreSettingsDeps): Promise<boolean> {
  const parsed = storeSettingsSchema.safeParse(await deps.settings.get('store'));
  return parsed.success && parsed.data.ebooksEnabled;
}

export async function setEbookStoreOpen(deps: StoreSettingsDeps, admin: Pick<AdminIdentity, 'email'>, ebooksEnabled: boolean): Promise<void> {
  await deps.settings.set('store', storeSettingsSchema.parse({ ebooksEnabled }), {
    actorEmail: admin.email,
    action: 'settings.store.update',
    entityType: 'settings',
    entityId: 'store',
    diff: { ebooksEnabled },
  });
}
