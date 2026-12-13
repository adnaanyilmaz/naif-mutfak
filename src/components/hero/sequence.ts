// Each scroll unit spans one viewport. Leave time to read at both ends.
export const steps = [0, 1, 2] as const;
export const changeAt = 0.24;
export const revealAt = 0.79;

export function sceneAt(time: number) {
  return Math.min(steps.length - 1, Math.max(0, Math.floor(time + 1 - changeAt)));
}

export function dropPose(index: number, topping: boolean) {
  const side = index % 2 ? -1 : 1;
  return {
    xPercent: side * (topping ? 30 + (index * 17) % 90 : 6),
    rotationX: side * (topping ? 118 + (index * 29) % 135 : 28),
    rotationY: -side * (topping ? 74 + (index * 31) % 80 : 14),
    rotation: side * (topping ? 42 + (index * 11) % 95 : 9),
  };
}
