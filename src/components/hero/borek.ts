// Coordinates in the unmirrored 1000 × 900 photographic frame.
function layer(image: string, x: number, y: number, width: number, height: number, finished = false) {
  return { image, x, y, width, height, finished };
}

export type Layer = ReturnType<typeof layer>;
export const contact = layer('contact', 32, 338, 960, 456, true);
const tray = (name: string, finished = false) => layer(name, 60, 236, 880, 510, finished);
const sheet = (name: string) => layer(name, 80, 251, 840, 454);
const cheese = [0, 1, 2].map(i => layer('cheese' + i, 80 + i * 280, 251, 280, 454));

export const raw = [
  tray('yufka'), sheet('yufka-leaf'), sheet('yufka-leaf'), ...cheese,
  sheet('yufka-leaf'), sheet('wash'),
];
export const baked = tray('borek', true);
