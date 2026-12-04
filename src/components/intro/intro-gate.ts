/**
 * First-visit gate for the home intro (HomeIntro.tsx). Pure helpers so the decision is unit-testable; the
 * pre-hydration script in IntroScript.tsx mirrors `decideIntro` in plain ES5.
 */
export const INTRO_STORAGE_KEY = 'nm-intro-seen';
export const INTRO_ATTR = 'data-intro';

/** play: full animation · still: reduced motion, final frame only · skip: already seen (or no storage). */
export type IntroMode = 'play' | 'still' | 'skip';

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** `window.localStorage` can throw (blocked cookies, sandboxed frames) or be missing (server): null then. */
export function getBrowserStorage(): KeyValueStorage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Without storage we cannot remember the visit, so the intro is treated as seen (never replays on every load). */
export function hasSeenIntro(storage: KeyValueStorage | null): boolean {
  if (!storage) return true;
  try {
    return storage.getItem(INTRO_STORAGE_KEY) === '1';
  } catch {
    return true;
  }
}

export function markIntroSeen(storage: KeyValueStorage | null): void {
  try {
    storage?.setItem(INTRO_STORAGE_KEY, '1');
  } catch {
    // Quota or privacy mode: nothing to remember with.
  }
}

export function decideIntro({ seen, reducedMotion }: { seen: boolean; reducedMotion: boolean }): IntroMode {
  if (seen) return 'skip';
  return reducedMotion ? 'still' : 'play';
}
