import { expect, it, vi } from 'vitest';
import { sha256Hex } from '@/lib/cloudflare/crypto';
import type { OutgoingEmail } from '@/lib/cloudflare/email';
import { createFakeSubscribersRepo, fakeId } from '@/test/fakes';
import { newsletterActionSchema, subscribeInputSchema } from '@/validators/api';
import { applyNewsletterLink, checkNewsletterLink } from './links.service';
import { prepareUnsubscribeToken, subscribe } from './subscribe.service';

const input = { email: 'ada@example.org', source: 'footer', locale: 'ar', referrerPath: null, utm: null } as const;

function setup() {
  const fake = createFakeSubscribersRepo();
  const sends: OutgoingEmail[] = [];
  const tasks: Promise<unknown>[] = [];
  const start = Date.now();
  const deps = {
    secret: 's'.repeat(40), subscribers: fake.repo, limiter: { allow: async () => true },
    now: () => new Date(start), newId: fakeId, siteUrl: 'https://example.org',
    sendMail: async (mail: OutgoingEmail) => { sends.push(mail); return true; },
    defer: (task: Promise<unknown>) => tasks.push(task), devLog: vi.fn(),
  };
  return { fake, sends, tasks, deps, start };
}

it('rotates confirmation after five minutes, never on GET, and sends both localized links', async () => {
  const { fake, sends, tasks, deps, start } = setup();
  const first = await subscribe(deps, input, 'ip');
  expect((await subscribe(deps, input, 'other')).outcome).toBe('unchanged');
  expect(tasks).toHaveLength(1);
  const link = { action: 'confirm', token: first.confirmToken };
  expect(await checkNewsletterLink(deps, link)).toBe(true);
  expect(await checkNewsletterLink(deps, link)).toBe(true);
  expect(fake.rows[0]?.status).toBe('pending');
  deps.now = () => new Date(start + 300_000);
  const next = await subscribe(deps, input, 'ip');
  expect(next.outcome).toBe('resent');
  expect(next.confirmToken).not.toBe(first.confirmToken);
  expect(await applyNewsletterLink(deps, link)).toBe(false);
  const current = { ...link, token: next.confirmToken };
  expect(await applyNewsletterLink(deps, current)).toBe(true);
  expect(await applyNewsletterLink(deps, current)).toBe(false);
  expect((await subscribe(deps, input, 'ip')).outcome).toBe('unchanged');
  await Promise.all(tasks);
  expect(sends).toHaveLength(2);
  expect(sends[1]?.html).toContain('lang="ar" dir="rtl"');
  expect(sends[1]?.text).toContain('/ar/newsletter/confirm?token=' + next.confirmToken);
  expect(deps.devLog).toHaveBeenCalledTimes(4);
  const token = await prepareUnsubscribeToken(deps, fake.rows[0]?.id ?? '');
  expect(fake.rows[0]?.unsubscribeTokenHash).toBe(await sha256Hex(token));
  expect(sends[0]?.headers?.['List-Unsubscribe']).toBe(`<https://example.org/api/newsletter/unsubscribe?locale=ar&token=${token}>`);
  expect(sends[1]?.text).toContain('/ar/newsletter/unsubscribe?token=' + token);
  const cancel = { action: 'unsubscribe', token };
  expect(await checkNewsletterLink(deps, cancel)).toBe(true);
  expect(fake.rows[0]?.status).toBe('active');
  expect(await applyNewsletterLink(deps, cancel)).toBe(true);
  expect(await applyNewsletterLink(deps, cancel)).toBe(true);
});

it('rejects expired and wrong-purpose links, and cancellation invalidates pending confirmation', async () => {
  const { deps, start } = setup();
  const { confirmToken } = await subscribe(deps, input, 'ip');
  const link = { action: 'confirm', token: confirmToken };
  expect(newsletterActionSchema.safeParse({ ...link, action: 'unsubscribe' }).success).toBe(false);
  expect(await checkNewsletterLink(deps, { action: 'confirm', token: ['x'] })).toBe(false);
  deps.now = () => new Date(start + 7 * 86_400_000);
  expect(await checkNewsletterLink(deps, link)).toBe(false);
  expect(await applyNewsletterLink(deps, link)).toBe(false);
  const next = await subscribe(deps, input, 'ip');
  const subscriber = await deps.subscribers.findByEmail(input.email);
  const token = await prepareUnsubscribeToken(deps, subscriber?.id ?? '');
  expect(await applyNewsletterLink(deps, { action: 'unsubscribe', token })).toBe(true);
  expect(await applyNewsletterLink(deps, { action: 'confirm', token: next.confirmToken })).toBe(false);
});

it('drops bearer paths from newsletter attribution', () => {
  expect(subscribeInputSchema.parse({ ...input, consent: true, referrerPath: '/ar/library/body.sig' }).referrerPath).toBeNull();
});
