'use server';

import { revalidatePath } from 'next/cache';
import { commentsDeps } from '@/services/container';
import { moderateComment } from '@/services/community/comments.service';
import { moderationInputSchema } from '@/validators/comments';
import { requireAdmin } from '../_server/require-admin';

export async function moderateCommentAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const parsed = moderationInputSchema.safeParse({ id: formData.get('id'), action: formData.get('action') });
  if (!parsed.success) return;
  const result = await moderateComment(commentsDeps(), admin, parsed.data);
  if (result.ok) {
    revalidatePath('/admin/comments');
    revalidatePath('/', 'layout');
  }
}
