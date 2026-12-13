import { describe, expect, it } from 'vitest';
import { dishes } from './dishes';
import { changeAt, sceneAt, steps } from './sequence';

describe('hero artboards', () => {
  it('renders only baked layers and their supports without motion', () => {
    const [borek, acma, baklava] = dishes;
    const layers = [...borek.raw, borek.baked, acma.pan, ...acma.rings.flat(),
      ...baklava.raw, baklava.baked, baklava.pour];
    expect(layers.filter(l => l.finished).map(l => l.image))
      .toEqual(['borek', 'pan', 'acma0', 'acma1', 'acma2', 'baklava']);
    for (const { x, y, width, height, image } of layers) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x + width).toBeLessThanOrEqual(1000);
      if (image !== 'pour') expect(y).toBeGreaterThanOrEqual(0);
      expect(y + height).toBeLessThanOrEqual(900);
    }
  });

  it('uses distinct photographs at every stage with a fixed bread baseline', () => {
    const { rings } = dishes[1];
    expect(new Set(rings.flat().map(l => l.image)).size).toBe(12);
    rings.forEach((ring, index) => {
      for (const layer of ring) {
        const front = index === 2;
        expect(layer.y + layer.height - 26 * (front ? 1 : 0.89)).toBeCloseTo(front ? 662 : 497);
      }
    });
  });

  it('aligns each filling strip with the pastry sheet', () => {
    for (const dish of [dishes[0], dishes[2]]) {
      const strips = dish.raw.filter(l => l.width === 280);
      expect(strips.map(l => l.x)).toEqual([80, 360, 640]);
      expect(strips.every(l => l.y === 251 && l.height === 454)).toBe(true);
    }
  });
});

describe('dish navigation', () => {
  it('targets finished poses and switches when the next base enters', () => {
    expect(steps.map(sceneAt)).toEqual(dishes.map((_, index) => index));
    for (const index of [0, 1]) {
      expect(sceneAt(index + changeAt - 0.01)).toBe(index);
      expect(sceneAt(index + changeAt + 0.01)).toBe(index + 1);
    }
  });
});
