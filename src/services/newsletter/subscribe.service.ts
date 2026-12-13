import { hmacSignHex, randomToken, sha256Hex } from '@/lib/cloudflare/crypto';
import type { Limiter } from '@/lib/cloudflare/rate-limit';
import type { SubscriberSource, SubscribersRepo } from '@/repositories/subscribers';
import { newsletterEmail } from './newsletter-email';
import { queueEmail, type MailDeps } from '../mail';
import type { Locale, Utm } from '@/validators/content';

export interface SubscribeDeps extends MailDeps {
  secret: string;
  limiter: Limiter;
  subscribers: SubscribersRepo;
  now: () => Date;
  newId: () => string;
}

export interface SubscribeInput {
  email: string;
  locale: Locale;
  source: Exclude<SubscriberSource, 'checkout'>;
  referrerPath: string | null;
  utm: Utm | null;
}

export type SubscribeResult =
  | { outcome: 'created' | 'resubscribed' | 'resent'; confirmToken: string }
  | { outcome: 'unchanged' | 'rate_limited'; confirmToken: null };

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function subscribe(deps: SubscribeDeps, input: SubscribeInput, clientKey: string): Promise<SubscribeResult> {
  if (!(await deps.limiter.allow(clientKey))) return { outcome: 'rate_limited', confirmToken: null };
  const email = normalizeEmail(input.email);
  const existing = await deps.subscribers.findByEmail(email);
  if (existing?.status === 'active' || existing?.status === 'bounced') return { outcome: 'unchanged', confirmToken: null };

  const previousStatus = existing?.status;
  const id = existing?.id ?? deps.newId();
  const confirmToken = randomToken();
  const unsubscribeToken = await deriveUnsubscribeToken(deps.secret, id);
  const consentAt = deps.now();
  const saved = await deps.subscribers.savePending({
    ...input, id, email, consentAt,
    confirmTokenHash: await sha256Hex(confirmToken),
    unsubscribeTokenHash: await sha256Hex(unsubscribeToken),
  }, new Date(consentAt.getTime() - 5 * 60_000));
  if (!saved) return { outcome: 'unchanged', confirmToken: null };

  queueEmail(deps, async () => newsletterEmail(deps.siteUrl, input.locale, email, confirmToken, unsubscribeToken));
  return { outcome: !previousStatus ? 'created' : previousStatus === 'pending' ? 'resent' : 'resubscribed', confirmToken };
}

export function deriveUnsubscribeToken(secret: string, id: string): Promise<string> {
  return hmacSignHex(secret, `newsletter:unsubscribe:v1:${id}`);
}

/** For subsequent campaigns, including legacy rows and the first send after a key rotation. */
export async function prepareUnsubscribeToken(deps: Pick<SubscribeDeps, 'secret' | 'subscribers'>, id: string) {
  const token = await deriveUnsubscribeToken(deps.secret, id);
  await deps.subscribers.setUnsubscribeHash(id, await sha256Hex(token));
  return token;
}
