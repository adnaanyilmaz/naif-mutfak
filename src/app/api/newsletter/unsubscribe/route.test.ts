import { expect, it, vi } from 'vitest';
import { GET, POST } from './route';

const unsubscribe = vi.hoisted(() => vi.fn());
vi.mock('@/services/container', () => ({ newsletterLinkDeps: () => ({ subscribers: { unsubscribe }, now: () => new Date() }) }));

it('redirects scanners to a button and only accepts explicit one-click POST', async () => {
  const url = 'https://example.org/api/newsletter/unsubscribe?locale=tr&token=' + 'a'.repeat(64);
  const get = GET(new Request(url));
  expect(get.status).toBe(303);
  expect(get.headers.get('Location')).toContain('/tr/newsletter/unsubscribe?token=');
  expect(get.headers.get('Referrer-Policy')).toBe('no-referrer');
  expect((await POST(new Request(url, { method: 'POST' }))).status).toBe(400);
  expect(unsubscribe).not.toHaveBeenCalled();
  const body = new URLSearchParams({ 'List-Unsubscribe': 'One-Click' });
  expect((await POST(new Request(url, { method: 'POST', body }))).status).toBe(204);
  expect(unsubscribe).toHaveBeenCalledOnce();
});
