'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { legalDeps } from '@/services/container';
import { saveLegal } from '@/services/settings/legal.service';
import { legalSettingsSchema } from '@/validators/settings';
import { requireAdmin } from '../_server/require-admin';

export async function saveLegalAction(form: FormData): Promise<void> {
  const admin = await requireAdmin();
  const parsed = legalSettingsSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect('/admin/legal?error=1');
  await saveLegal(legalDeps(), admin, parsed.data);
  revalidatePath('/', 'layout');
  redirect('/admin/legal?saved=1');
}
