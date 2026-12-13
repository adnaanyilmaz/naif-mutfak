// Each scroll unit spans one viewport. Leave time to read at both ends.
export const steps = [0, 1, 2] as const;
export const changeAt = 0.24;
export const revealAt = 0.79;

export function sceneAt(time: number) {
  return Math.min(steps.length - 1, Math.max(0, Math.floor(time + 1 - changeAt)));
}
