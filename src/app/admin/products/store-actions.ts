'use server';

import { revalidatePath } from 'next/cache';
import { storeSettingsDeps } from '@/services/container';
import { setEbookStoreOpen } from '@/services/settings/store.service';
import { storeSettingsSchema } from '@/validators/settings';
import { requireAdmin } from '../_server/require-admin';

export async function setEbookStoreOpenAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const parsed = storeSettingsSchema.safeParse({ ebooksEnabled: formData.get('ebooksEnabled') === 'true' });
  if (!parsed.success) return;
  await setEbookStoreOpen(storeSettingsDeps(), admin, parsed.data.ebooksEnabled);
  revalidatePath('/', 'layout');
}
