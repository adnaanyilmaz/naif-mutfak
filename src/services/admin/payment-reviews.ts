import { z } from 'zod';
import type { createPaymentReviews } from '@/repositories/payment-reviews';
import type { WebhookDeps } from '../payments/webhook.service';
import { assertOwner, type AdminIdentity } from './auth.service';

type Deps = Pick<WebhookDeps, 'products' | 'queueReceipt' | 'now'> & {
  reviews: ReturnType<typeof createPaymentReviews>;
};
type Row = Awaited<ReturnType<Deps['reviews']['list']>>[number];

async function candidate(deps: Deps, row: Row) {
  if (row.reason?.includes('missing_email')) return null;
  if (!row.reason?.includes('unknown_variant')) return row.variantId;
  return row.edition ? deps.products.findVariantIdByProviderRef(row.provider, row.edition) : null;
}

const reason = z.enum(['unknown_variant', 'variant_mismatch', 'unsupported_currency', 'missing_email']);

export async function paymentReviews(deps: Deps, admin: AdminIdentity) {
  assertOwner(admin);
  return Promise.all((await deps.reviews.list()).map(async row => ({
    ...row, candidate: await candidate(deps, row),
    reasons: (row.reason ?? '').split(',').map(value => reason.parse(value)),
  })));
}

const decision = z.object({ id: z.uuid(), action: z.enum(['approve', 'refund']), variant: z.string(), reason: z.string() });

export async function resolvePayment(deps: Deps, admin: AdminIdentity, form: FormData) {
  assertOwner(admin);
  const input = decision.parse(Object.fromEntries(form));
  const row = await deps.reviews.find(input.id);
  if (!row || row.reason !== input.reason) return false;
  const variant = input.action === 'approve' ? await candidate(deps, row) : null;
  if (input.action === 'approve' && (!variant || input.variant !== variant)) return false;
  const won = await deps.reviews.resolve(row, admin.email, variant, deps.now());
  if (won && variant) deps.queueReceipt(row.id);
  return won;
}
