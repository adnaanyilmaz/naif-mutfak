import { describe, expect, it } from 'vitest';
import { buildShareLinks } from './share';

describe('buildShareLinks', () => {
  it('encodes title and url', () => {
    const links = buildShareLinks({ url: 'https://naif.test/tr/blog/ekmek', title: 'Ekmek & Tuz', imageUrl: 'https://naif.test/a.jpg' });
    expect(links.whatsapp).toBe('https://wa.me/?text=Ekmek%20%26%20Tuz%20https%3A%2F%2Fnaif.test%2Ftr%2Fblog%2Fekmek');
    expect(links.pinterest).toContain('media=https%3A%2F%2Fnaif.test%2Fa.jpg');
  });

  it('omits the Pinterest media when there is no image', () => {
    expect(buildShareLinks({ url: 'https://naif.test/x', title: 'X', imageUrl: null }).pinterest).not.toContain('media=');
  });
});
