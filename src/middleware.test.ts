import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server';
import { expect, it, vi } from 'vitest';
import { config } from './middleware';

// Only test Next's matcher. The next-intl runtime needs the Next bundler.
vi.mock('next-intl/middleware', () => ({ default: () => vi.fn() }));

it('skips root metadata files without disabling locale routing', () => {
  expect(unstable_doesMiddlewareMatch({ config, url: '/sitemap.xml' })).toBe(false);
  expect(unstable_doesMiddlewareMatch({ config, url: '/robots.txt' })).toBe(false);
  expect(unstable_doesMiddlewareMatch({ config, url: '/blog' })).toBe(true);
  expect(unstable_doesMiddlewareMatch({ config, url: '/ar/library/body.signature' })).toBe(true);
});
