import { describe, expect, it } from 'vitest';
import { decideIntro, getBrowserStorage, hasSeenIntro, INTRO_STORAGE_KEY, type KeyValueStorage, markIntroSeen } from './intro-gate';

function memoryStorage(): KeyValueStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      data.set(k, v);
    },
  };
}

const throwing: KeyValueStorage = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('blocked');
  },
};

describe('decideIntro', () => {
  it('plays on a first visit', () => {
    expect(decideIntro({ seen: false, reducedMotion: false })).toBe('play');
  });
  it('shows only the final frame under reduced motion', () => {
    expect(decideIntro({ seen: false, reducedMotion: true })).toBe('still');
  });
  it('skips once seen, whatever the motion setting', () => {
    expect(decideIntro({ seen: true, reducedMotion: false })).toBe('skip');
    expect(decideIntro({ seen: true, reducedMotion: true })).toBe('skip');
  });
});

describe('intro storage', () => {
  it('remembers the visit', () => {
    const s = memoryStorage();
    expect(hasSeenIntro(s)).toBe(false);
    markIntroSeen(s);
    expect(s.data.get(INTRO_STORAGE_KEY)).toBe('1');
    expect(hasSeenIntro(s)).toBe(true);
  });
  it('treats missing or throwing storage as seen and never throws', () => {
    expect(hasSeenIntro(null)).toBe(true);
    expect(hasSeenIntro(throwing)).toBe(true);
    expect(() => markIntroSeen(throwing)).not.toThrow();
    expect(() => markIntroSeen(null)).not.toThrow();
  });
  it('returns null outside the browser', () => {
    expect(getBrowserStorage()).toBeNull();
  });
});
