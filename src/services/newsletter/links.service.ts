import { sha256Hex } from '@/lib/cloudflare/crypto';
import type { SubscribersRepo } from '@/repositories/subscribers';
import { newsletterActionSchema } from '@/validators/api';

interface LinkDeps {
  subscribers: SubscribersRepo;
  now: () => Date;
}

const cutoff = (now: Date) => new Date(now.getTime() - 7 * 86_400_000);

/** Scanner-safe GET. Only read methods are available here. */
export async function checkNewsletterLink(
  deps: { subscribers: Pick<SubscribersRepo, 'canConfirm' | 'canUnsubscribe'>; now: () => Date }, input: unknown,
) {
  const parsed = newsletterActionSchema.safeParse(input);
  if (!parsed.success) return false;
  const hash = await sha256Hex(parsed.data.token);
  return parsed.data.action === 'confirm'
    ? deps.subscribers.canConfirm(hash, cutoff(deps.now()))
    : deps.subscribers.canUnsubscribe(hash);
}

/** Repeat all checks in the atomic write. GET is neither required nor trusted. */
export async function applyNewsletterLink(deps: LinkDeps, input: unknown) {
  const parsed = newsletterActionSchema.safeParse(input);
  if (!parsed.success) return false;
  const hash = await sha256Hex(parsed.data.token);
  const now = deps.now();
  return parsed.data.action === 'confirm'
    ? deps.subscribers.confirm(hash, cutoff(now), now)
    : deps.subscribers.unsubscribe(hash, now);
}
