'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { authorDeps } from '@/services/container';
import { saveAuthor } from '@/services/settings/author.service';
import { authorInputSchema } from '@/validators/settings';
import { requireAdmin } from '../_server/require-admin';

export async function saveAuthorAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const text = (k: string) => {
    const v = formData.get(k);
    return typeof v === 'string' ? v : '';
  };
  const parsed = authorInputSchema.safeParse({ name: text('name'), bio: { tr: text('bio_tr'), en: text('bio_en'), ar: text('bio_ar') } });
  if (!parsed.success) redirect('/admin/author?error=1');
  await saveAuthor(authorDeps(), admin, parsed.data);
  revalidatePath('/', 'layout');
  redirect('/admin/author?saved=1');
}
