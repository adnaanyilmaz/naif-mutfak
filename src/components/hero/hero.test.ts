import { describe, expect, it } from 'vitest';
import { baked, contact, raw } from './borek';

describe('tray börek', () => {
  it('loads only the baked tray and its shadow in static mode', () => {
    const layers = [contact, ...raw, baked];
    expect(layers.filter(layer => layer.finished).map(layer => layer.image))
      .toEqual(['contact', 'borek']);
    for (const { x, y, width, height } of layers) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x + width).toBeLessThanOrEqual(1000);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y + height).toBeLessThanOrEqual(900);
    }
  });

  it('sandwiches three aligned cheese strips between the pastry sheets', () => {
    expect(raw.map(layer => layer.image)).toEqual([
      'yufka', 'yufka-leaf', 'yufka-leaf', 'cheese0', 'cheese1', 'cheese2', 'yufka-leaf', 'wash',
    ]);
    const strips = raw.slice(3, 6);
    expect(strips.map(layer => layer.x)).toEqual([80, 360, 640]);
    expect(strips.every(layer => layer.y === 251 && layer.width === 280 && layer.height === 454)).toBe(true);
  });
});
