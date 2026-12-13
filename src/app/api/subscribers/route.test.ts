import { expect, it, vi } from 'vitest';
import { sha256Hex } from '@/lib/cloudflare/crypto';
import { POST } from './route';

const bindings = vi.hoisted(() => ({
  limit: vi.fn(async (_input: { key: string }) => ({ success: false })),
  present: true,
  tasks: new Array<Promise<unknown>>(),
  send: vi.fn(async () => true),
}));

vi.mock('@/lib/cloudflare/env', () => ({
  getSigningSecret: () => 's'.repeat(32),
  getEnv: () => ({ SITE_URL: 'https://example.org', ENVIRONMENT: 'preview' }),
  waitUntil: (p: Promise<unknown>) => bindings.tasks.push(p),
  getBindings: () => ({
    EMAIL_FROM: 'mailer@example.org', EMAIL: { send: bindings.send },
    ...(bindings.present ? { SUBSCRIBE_LIMITER: { limit: bindings.limit } } : {}),
  }),
}));
vi.mock('@/lib/cloudflare/db', () => ({ getDb: () => ({}) }));
vi.mock('@/repositories/subscribers', async () => {
  const { createFakeSubscribersRepo } = await import('@/test/fakes');
  const fake = createFakeSubscribersRepo([{ id: 'existing', email: 'active@example.org', status: 'active' }]);
  return { createSubscribersRepo: () => fake.repo };
});

function request(email = 'reader@example.org') {
  return new Request('https://example.org/api/subscribers', {
    method: 'POST',
    headers: { 'cf-connecting-ip': '192.0.2.1', 'content-type': 'application/json' },
    body: JSON.stringify({ email, locale: 'tr', source: 'footer', consent: true }),
  });
}

it('returns 429 and sends only the salted IP hash to the subscription limiter', async () => {
  bindings.present = true;
  const response = await POST(request());
  expect(response.status).toBe(429);
  expect(await response.json()).toEqual({ ok: false, error: 'rate_limited' });
  expect(bindings.limit).toHaveBeenCalledWith({ key: (await sha256Hex('naif-mutfak:192.0.2.1')).slice(0, 32) });
});

it('returns identical responses on preview without webhook credentials and defers only one send', async () => {
  bindings.present = false;
  const log = vi.spyOn(console, 'info').mockImplementation(() => undefined);
  try {
    for (const email of ['reader@example.org', 'reader@example.org', 'active@example.org']) {
      const res = await POST(request(email));
      expect(res.status).toBe(202);
      expect(await res.json()).toEqual({ ok: true });
      expect(res.headers.get('cache-control')).toBe('no-store');
    }
    expect(bindings.tasks).toHaveLength(1);
    await Promise.all(bindings.tasks);
    expect(bindings.send).toHaveBeenCalledOnce();
    expect(log).not.toHaveBeenCalled();
  } finally {
    log.mockRestore();
  }
});
