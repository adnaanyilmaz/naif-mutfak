import { createElement, type ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it } from 'vitest';
import en from '../../../messages/en.json';
import { ThemeSwitch } from '@/components/layout/ThemeSwitch';
import { RecipeCardInteractive } from './RecipeCardInteractive';

function render(convertible: boolean) {
  const item = { id: 'a', quantity: 1.5, name: 'flour', unit: 'cup', scalable: true };
  const controls = createElement(RecipeCardInteractive, {
    key: 'card', slug: 'bread', postId: 'p', baseServings: 4, instructions: [], stepImageUrls: {}, showTimers: false, yieldUnit: null,
    ingredients: [{ items: [convertible ? { ...item, unitGrams: 120 } : item] }],
  });
  const provider: ComponentProps<typeof NextIntlClientProvider> = {
    locale: 'en', messages: en, timeZone: 'UTC',
    children: [controls, createElement(ThemeSwitch, { key: 'theme' })],
  };
  return renderToStaticMarkup(createElement(NextIntlClientProvider, provider));
}

describe('server-rendered preferences', () => {
  it('begins with authored measures and a printable base URL', () => {
    const html = render(true);
    expect(html).toContain('1½');
    expect(html).toContain('/en/blog/bread/print?s=4&amp;u=cups');
    expect(html).toContain(en.Recipe.gramsLabel);
    expect(html).toContain(en.Theme.auto);
  });

  it('omits the switch when a conversion is missing', () => {
    expect(render(false)).not.toContain(en.Recipe.gramsLabel);
  });
});
