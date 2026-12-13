import { describe, expect, it } from 'vitest';
import { dishes } from './dishes';
import { changeAt, sceneAt, steps } from './sequence';

describe('hero artboards', () => {
  it('keeps each finished layer in the frame', () => {
    for (const { layers } of dishes) {
      for (const { width, height, x, top } of layers) {
        expect(x - width / 2).toBeGreaterThanOrEqual(0);
        expect(x + width / 2).toBeLessThanOrEqual(1000);
        expect(top).toBeGreaterThan(0);
        expect(top + height).toBeLessThanOrEqual(900);
      }
    }
  });

  it('overlaps each stacked layer with its support', () => {
    for (const { layers, id } of dishes) {
      if (id === 'pizza') continue;
      layers.forEach((piece, i) => {
        const support = layers[i - 1];
        if (!support) return;
        // The bottom bun sits entirely inside the plate's projected ellipse.
        if (i > 1) expect(piece.top).toBeLessThan(support.top);
        expect(piece.top + piece.height).toBeGreaterThan(support.top);
        expect(piece.top + piece.height).toBeLessThan(support.top + support.height);
      });
    }
  });

  it('keeps topping centres inside the sauce ellipse', () => {
    for (const { x, top, height } of dishes[1].layers.slice(1)) {
      const distance = Math.hypot((x - 500) / 380, (top + height / 2 - 368) / 155);
      expect(distance).toBeLessThan(1);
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
