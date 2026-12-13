import { expect, it, vi } from 'vitest';
import { HEAD } from './route';

vi.mock('@/services/container', () => ({ deliveryDeps: () => { throw new Error('Unexpected download'); } }));

it('rejects HEAD without invoking download dependencies', () => {
  const result = HEAD();
  expect(result.status).toBe(405);
  expect(result.headers.get('Allow')).toBe('GET');
  expect(result.body).toBeNull();
});
