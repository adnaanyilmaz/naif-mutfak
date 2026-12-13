'use client';

import { useState, useSyncExternalStore } from 'react';

function subscribe(notify: () => void) {
  window.addEventListener('storage', notify);
  window.addEventListener('nm:preference', notify);
  return () => {
    window.removeEventListener('storage', notify);
    window.removeEventListener('nm:preference', notify);
  };
}

function serverValue() {
  return null;
}

/** The first client render uses the server default. Blocked storage still allows in-page changes. */
export function usePreference(key: string) {
  const [temporary, setTemporary] = useState<string | null>(null);
  const stored = useSyncExternalStore(subscribe, () => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }, serverValue);

  function save(value: string) {
    try {
      localStorage.setItem(key, value);
      setTemporary(null);
      window.dispatchEvent(new Event('nm:preference'));
    } catch {
      setTemporary(value);
    }
  }
  return [temporary ?? stored, save] as const;
}
