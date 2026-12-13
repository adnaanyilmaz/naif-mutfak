// Intrinsic dimensions of the trimmed WebPs. Coordinates use a 1000 × 900 artboard.
export const images = {
  plate: [1000, 523],
  'bun-bottom': [800, 252],
  patty: [800, 306],
  greens: [800, 180],
  'bun-top': [800, 314],
  'pizza-base': [1000, 564],
  mozzarella: [300, 182],
  tomato: [300, 235],
  basil: [300, 180],
  'cake-stand': [1000, 370],
  'cake-layer': [800, 284],
  berries: [642, 255],
} as const;

type Ingredient = keyof typeof images;

function layer(image: Ingredient, width: number, bottom: number, x = 500, angle = 0, squash = 1) {
  const [w, h] = images[image];
  const height = width * h / w * squash;
  return { image, width, height, x, top: bottom - height, angle };
}

export type Layer = ReturnType<typeof layer>;

// Anchor each layer's front edge to the visible thickness of the layer beneath it.
const plate = layer('plate', 960, 790, 500, 0, 0.57);
const bun = layer('bun-bottom', 635, plate.top + plate.height * 0.72);
const patty = layer('patty', 655, bun.top + bun.height * 0.57);
const greens = layer('greens', 695, patty.top + patty.height * 0.46);
const crown = layer('bun-top', 643, greens.top + greens.height * 0.46);

const stand = layer('cake-stand', 890, 870);
const sponge = layer('cake-layer', 645, stand.top + stand.height * 0.29);
const middle = layer('cake-layer', 651, sponge.top + sponge.height * 0.49, 497, -0.6, 0.95);
const upper = layer('cake-layer', 639, middle.top + middle.height * 0.48, 503, 0.4);
const fruit = layer('berries', 500, upper.top + upper.height * 0.51, 496);

// The toppings were photographed from higher up than the board.
function topping(image: 'mozzarella' | 'tomato' | 'basil', width: number, x: number, y: number, angle: number) {
  const piece = layer(image, width, y, x, angle, { mozzarella: 0.79, tomato: 0.62, basil: 0.82 }[image]);
  return { ...piece, top: y - piece.height / 2 };
}

export const dishes = [
  { id: 'burger', layers: [plate, bun, patty, greens, crown] },
  {
    id: 'pizza',
    layers: [
      layer('pizza-base', 1000, 732),
      topping('mozzarella', 164, 371, 277, -6),
      topping('mozzarella', 166, 680, 307, 11),
      topping('mozzarella', 188, 470, 362, -4),
      topping('mozzarella', 155, 238, 392, 8),
      topping('mozzarella', 171, 608, 461, -7),
      topping('mozzarella', 145, 780, 397, 5),
      topping('tomato', 125, 533, 269, -7),
      topping('tomato', 122, 243, 323, 9),
      topping('tomato', 133, 612, 376, -10),
      topping('tomato', 136, 341, 433, 5),
      topping('tomato', 129, 458, 481, -4),
      topping('tomato', 113, 751, 457, 8),
      topping('basil', 118, 436, 315, 26),
      topping('basil', 109, 684, 359, -24),
      topping('basil', 129, 315, 375, -38),
      topping('basil', 121, 534, 430, 14),
      topping('basil', 99, 593, 298, 151),
    ],
  },
  { id: 'cake', layers: [stand, sponge, middle, upper, fruit] },
] as const;
