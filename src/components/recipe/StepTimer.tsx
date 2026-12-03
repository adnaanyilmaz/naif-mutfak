'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { LOCALE_META } from '@/i18n/config';
import { formatClock, remainingSeconds } from '@/services/recipe/timer';

type State = { kind: 'idle' } | { kind: 'running'; endAt: number } | { kind: 'paused'; left: number } | { kind: 'done' };

const button =
  'inline-flex min-h-11 items-center gap-2 rounded-pill border border-edge bg-paper px-4 text-ui font-semibold tabular-nums transition-colors duration-200 hover:border-charcoal';

/** Countdown for a step that has a duration set in the editor. */
export function StepTimer({ seconds }: { seconds: number }) {
  const t = useTranslations('Recipe');
  const locale = useLocale();
  const [state, setState] = useState<State>({ kind: 'idle' });
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (state.kind !== 'running') return;
    const id = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (remainingSeconds(state.endAt, current) === 0) {
        setState({ kind: 'done' });
        navigator.vibrate?.([300, 150, 300]);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [state]);

  const digits = new Intl.NumberFormat(LOCALE_META[locale].intlTag, { useGrouping: false });
  const clock = (value: number) => formatClock(value).replace(/\d/g, (d) => digits.format(Number(d)));
  const left = state.kind === 'running' ? remainingSeconds(state.endAt, now) : state.kind === 'paused' ? state.left : seconds;

  const start = (duration: number) => {
    const current = Date.now();
    setNow(current);
    setState({ kind: 'running', endAt: current + duration * 1000 });
  };

  return (
    <div className="mt-2 ms-15 flex flex-wrap items-center gap-2 print:hidden">
      {state.kind === 'running' ? (
        <button type="button" className={button} onClick={() => setState({ kind: 'paused', left })}>
          <span aria-hidden>❚❚</span>
          {t('timerPause', { time: clock(left) })}
        </button>
      ) : (
        <button type="button" className={button} onClick={() => start(state.kind === 'paused' ? state.left : seconds)}>
          <span aria-hidden>⏱</span>
          {state.kind === 'paused' ? t('timerResume', { time: clock(left) }) : t('timerStart', { time: clock(seconds) })}
        </button>
      )}
      {(state.kind === 'paused' || state.kind === 'running') && (
        <button type="button" className={button} onClick={() => setState({ kind: 'idle' })}>
          {t('timerReset')}
        </button>
      )}
      <span role="status" className="text-ui font-semibold text-olive">
        {state.kind === 'done' ? t('timerDone') : ''}
      </span>
    </div>
  );
}
