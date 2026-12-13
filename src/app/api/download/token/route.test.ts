import { expect, it, vi } from 'vitest';
import { mintLibraryToken, mintOrderCookie, verifyDownloadToken } from '@/services/payments/delivery.service';
import { createFakeOrdersRepo, fakeId, VARIANT_EN } from '@/test/fakes';
import { downloadTokenResponseSchema } from '@/validators/order-status-response';
import { downloadRequestSchema } from '@/validators/api';
import { POST } from './route';

const secret = 's'.repeat(32);
const now = new Date();
const orderId = fakeId();
const other = fakeId();
const { repo } = createFakeOrdersRepo([orderId, other].map((id) => ({
  id, provider: 'lemonsqueezy', providerOrderId: null, variantId: VARIANT_EN,
  customerLocale: 'en', status: 'paid', downloadCount: 0, maxDownloads: 10,
})));
vi.mock('next/headers', () => ({ cookies: async () => {
  const value = await mintOrderCookie(secret, other, now);
  return { get: () => ({ value }) };
} }));
vi.mock('@/services/container', () => ({ deliveryDeps: () => ({ orders: repo, secret, now: () => now }) }));

const request = (body = '') => POST(new Request('https://example.org/api/download/token', { method: 'POST', body }));

it('keeps empty-body checkout and gives the explicit library token precedence over another cookie', async () => {
  const libToken = await mintLibraryToken(secret, orderId, now);
  for (const [body, id] of [['', other], [JSON.stringify({ libToken }), orderId]] as const) {
    const result = await request(body);
    const data = downloadTokenResponseSchema.parse(await result.json());
    expect(await verifyDownloadToken(secret, data.url.slice('/api/download/'.length), now)).toMatchObject({ valid: true, orderId: id });
  }
  expect((await request('{"libToken":"wrong.signature"}')).status).toBe(401);
  expect((await request('{')).status).toBe(400);
  expect(downloadRequestSchema.safeParse({ email: 'a@example.org' }).success).toBe(false);
  expect(downloadRequestSchema.safeParse({ libToken: 'a'.repeat(1024) + '.sig' }).success).toBe(false);
});
