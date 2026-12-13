// Coordinates in the unmirrored 1000 × 900 photographic frame.
function layer(image: string, x: number, y: number, width: number, height: number, finished = false) {
  return { image, x, y, width, height, finished };
}

export type Layer = ReturnType<typeof layer>;
export const contact = layer('contact', 32, 338, 960, 456, true);
const tray = (name: string, finished = false) => layer(name, 60, 236, 880, 510, finished);
const sheet = (name: string) => layer(name, 80, 251, 840, 454);
const filling = (name: string) => [0, 1, 2].map(i => layer(name + i, 80 + i * 280, 251, 280, 454));

// Each trimmed ring includes its own shadow with 12px start and 10px top padding.
function ring(x: number, index: number) {
  const scale = index === 2 ? 1 : 0.89;
  const base = index === 2 ? 662 : 497;
  function pose(name: string, w: number, h: number) {
    return layer(name + index, x - (w / 2 + 12) * scale, base - (h + 10) * scale,
      (w + 36) * scale, (h + 36) * scale, name === 'acma');
  }
  return [pose('bend', 316, 188), pose('join', 302, 190), pose('proof', 338, 207), pose('acma', 368, 223)];
}

export const dishes = [
  {
    id: 'borek', category: 'borek-katmer',
    raw: [tray('yufka'), sheet('yufka-leaf'), sheet('yufka-leaf'), ...filling('cheese'),
      sheet('yufka-leaf'), sheet('wash')],
    baked: tray('borek', true),
  },
  {
    id: 'acma', category: 'ekmekler', pan: tray('pan', true),
    rings: [333, 667, 500].map(ring),
  },
  {
    id: 'baklava', category: 'tatlilar',
    raw: [tray('filo'), ...Array.from({ length: 3 }, () => sheet('filo-leaf')), ...filling('walnut'),
      sheet('filo-leaf'), sheet('filo-leaf'), sheet('score')],
    baked: tray('baklava', true), pour: layer('pour', 457, -94, 86, 580),
  },
] as const;
