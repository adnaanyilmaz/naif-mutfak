'use server';

import { revalidatePath } from 'next/cache';
import { resolvePayment } from '@/services/admin/payment-reviews';
import { paymentReviewDeps } from '@/services/container';
import { requireOwner } from '../_server/require-admin';

export async function decidePayment(form: FormData) {
  const owner = await requireOwner();
  await resolvePayment(paymentReviewDeps(), owner, form);
  revalidatePath('/admin/payments');
}
