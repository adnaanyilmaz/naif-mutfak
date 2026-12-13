'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { resolvePayment } from '@/services/admin/payment-reviews';
import { paymentReviewDeps } from '@/services/container';
import { requireOwner } from '../_server/require-admin';

export async function decidePayment(form: FormData) {
  const owner = await requireOwner();
  const accepted = await resolvePayment(paymentReviewDeps(), owner, form);
  revalidatePath('/admin/payments');
  redirect(accepted ? '/admin/payments' : '/admin/payments?decision=rejected');
}
