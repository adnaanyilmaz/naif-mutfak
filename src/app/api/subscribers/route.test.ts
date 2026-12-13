import { expect, it, vi } from 'vitest';
import { sha256Hex } from '@/lib/cloudflare/crypto';
import { POST } from './route';

const bindings = vi.hoisted(() => ({
  limit: vi.fn(async (_input: { key: string }) => ({ success: false })),
  present: true,
}));

vi.mock('@/lib/cloudflare/env', () => ({
  getBindings: () => bindings.present ? { SUBSCRIBE_LIMITER: { limit: bindings.limit } } : {},
}));
vi.mock('@/lib/cloudflare/db', () => ({ getDb: () => ({}) }));
vi.mock('@/repositories/subscribers', async () => {
  const { createFakeSubscribersRepo } = await import('@/test/fakes');
  return { createSubscribersRepo: () => createFakeSubscribersRepo().repo };
});

function request() {
  return new Request('https://example.org/api/subscribers', {
    method: 'POST',
    headers: { 'cf-connecting-ip': '192.0.2.1', 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'reader@example.org', locale: 'tr', source: 'footer', consent: true }),
  });
}

it('returns 429 and sends only the salted IP hash to the subscription limiter', async () => {
  bindings.present = true;
  const response = await POST(request());
  expect(response.status).toBe(429);
  expect(await response.json()).toEqual({ ok: false, error: 'rate_limited' });
  expect(bindings.limit).toHaveBeenCalledWith({ key: (await sha256Hex('naif-mutfak:192.0.2.1')).slice(0, 32) });
});

it('accepts a subscription without a rate-limit binding', async () => {
  bindings.present = false;
  expect((await POST(request())).status).toBe(202);
});
