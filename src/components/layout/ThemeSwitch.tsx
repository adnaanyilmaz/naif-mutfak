'use client';

import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { usePreference } from '@/components/use-preference';

export function ThemeSwitch() {
  const t = useTranslations('Theme');
  const [saved, save] = usePreference('nm:theme');
  const current = saved === 'light' || saved === 'dark' ? saved : 'auto';

  useEffect(() => {
    // A null server snapshot must not undo the pre-paint script during hydration.
    if (saved !== null) document.documentElement.dataset.theme = current;
  }, [saved, current]);

  return (
    <div role="group" aria-label={t('label')} className="flex flex-wrap gap-2 rounded-pill border border-edge p-1">
      {(['auto', 'light', 'dark'] as const).map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={current === value}
          onClick={() => {
            document.documentElement.dataset.theme = value;
            save(value);
          }}
          className={`min-h-11 min-w-11 rounded-pill px-3 text-ui font-semibold ${
            current === value ? 'bg-terracotta text-on-accent' : 'text-stone hover:bg-paper'
          }`}
        >
          {t(value)}
        </button>
      ))}
    </div>
  );
}
