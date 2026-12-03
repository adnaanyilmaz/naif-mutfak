import { describe, expect, it } from 'vitest';
import { formatClock, remainingSeconds } from './timer';

describe('formatClock', () => {
  it('formats minutes and hours', () => {
    expect(formatClock(65)).toBe('1:05');
    expect(formatClock(600)).toBe('10:00');
    expect(formatClock(3723)).toBe('1:02:03');
    expect(formatClock(-3)).toBe('0:00');
  });
});

describe('remainingSeconds', () => {
  it('rounds up and never goes below zero', () => {
    expect(remainingSeconds(10_000, 8_500)).toBe(2);
    expect(remainingSeconds(10_000, 20_000)).toBe(0);
  });
});
