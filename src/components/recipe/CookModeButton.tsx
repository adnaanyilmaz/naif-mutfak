'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

const subscribe = () => () => undefined;

/** Keeps the screen awake while cooking (Screen Wake Lock API). Hidden where unsupported. */
export function CookModeButton({ label }: { label: string }) {
  const supported = useSyncExternalStore(
    subscribe,
    () => 'wakeLock' in navigator,
    () => false,
  );
  const [on, setOn] = useState(false);

  useEffect(() => {
    if (!on) return;
    let lock: WakeLockSentinel | null = null;
    let cancelled = false;
    // The browser drops the lock when the tab is hidden, so take it again on return.
    const acquire = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const next = await navigator.wakeLock.request('screen');
        if (cancelled) await next.release();
        else lock = next;
      } catch {
        setOn(false);
      }
    };
    void acquire();
    document.addEventListener('visibilitychange', acquire);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', acquire);
      void lock?.release();
    };
  }, [on]);

  if (!supported) return null;
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => setOn((v) => !v)}
      className={`inline-flex min-h-11 items-center gap-2 rounded-pill border px-4 text-ui font-semibold transition-colors duration-200 ease-editorial print:hidden ${on ? 'border-olive bg-olive-tint text-olive' : 'border-edge bg-paper hover:border-charcoal'}`}
    >
      <span aria-hidden>{on ? '✓' : '☀'}</span>
      {label}
    </button>
  );
}
