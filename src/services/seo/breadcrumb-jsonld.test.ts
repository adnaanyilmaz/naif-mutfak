import { describe, expect, it } from 'vitest';
import { buildBreadcrumbJsonLd } from './breadcrumb-jsonld';

describe('buildBreadcrumbJsonLd', () => {
  it('numbers the trail from 1', () => {
    const out = buildBreadcrumbJsonLd([{ name: 'Tarifler', url: 'https://n/tr/blog' }, { name: 'Ekmek', url: 'https://n/tr/blog/ekmek' }]);
    expect(out.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Tarifler', item: 'https://n/tr/blog' },
      { '@type': 'ListItem', position: 2, name: 'Ekmek', item: 'https://n/tr/blog/ekmek' },
    ]);
  });
});
