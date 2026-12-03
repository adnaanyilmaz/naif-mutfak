'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useId, useState, useSyncExternalStore } from 'react';

const subscribe = () => () => undefined;

/**
 * Cook mode: keeps the screen awake while cooking (Screen Wake Lock API). Rendered as a labelled on/off switch
 * with a one-line explanation, so visitors see both what it does and whether it is on. Hidden where unsupported.
 */
export function CookModeButton() {
  const t = useTranslations('Recipe');
  const hintId = useId();
  const supported = useSyncExternalStore(
    subscribe,
    () => 'wakeLock' in navigator,
    () => false,
  );
  const [on, setOn] = useState(false);
  const [failed, setFailed] = useState(false);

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
        setFailed(true);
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
    <div
      className={`mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border p-3 ps-4 transition-colors duration-200 ease-editorial print:hidden ${
        on ? 'border-olive bg-olive-tint' : 'border-transparent bg-terracotta-tint'
      }`}
    >
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-describedby={hintId}
        onClick={() => {
          setFailed(false);
          setOn((v) => !v);
        }}
        className="inline-flex min-h-11 items-center gap-3 rounded-pill text-ui font-semibold"
      >
        <span aria-hidden>☀</span>
        {t('cookMode')}
        {/* Track + knob: the knob slides with transform only (DESIGN.md › Motion). */}
        <span aria-hidden className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-pill transition-colors duration-200 ${on ? 'bg-olive' : 'bg-edge'}`}>
          <span
            className={`absolute start-1 size-5 rounded-full bg-paper shadow-card transition-transform duration-200 ease-editorial ${on ? 'translate-x-5 rtl:-translate-x-5' : ''}`}
          />
        </span>
        <span className={`min-w-12 ${on ? 'text-olive' : 'text-muted'}`}>{on ? t('cookModeOn') : t('cookModeOff')}</span>
      </button>
      <p id={hintId} aria-live="polite" className={`flex-1 basis-56 text-[0.875rem] ${failed ? 'text-danger' : on ? 'text-olive' : 'text-stone'}`}>
        {failed ? t('cookModeFailed') : on ? t('cookModeActive') : t('cookModeHint')}
      </p>
    </div>
  );
}
