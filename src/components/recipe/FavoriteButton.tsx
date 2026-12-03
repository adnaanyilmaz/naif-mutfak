'use client';

import { useTranslations } from 'next-intl';
import { useSyncExternalStore } from 'react';
import { FAVORITES_KEY, parseFavorites, toggleFavorite } from '@/services/content/favorites';

const listeners = new Set<() => void>();

function read(): string {
  try {
    return localStorage.getItem(FAVORITES_KEY) ?? '';
  } catch {
    return '';
  }
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener('storage', cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', cb);
  };
}

/** Shared by the button and the favourites page so both stay in sync within the tab. */
export function useFavorites(): [string[], (id: string) => void] {
  const raw = useSyncExternalStore(subscribe, read, () => '');
  const ids = parseFavorites(raw || null);
  const toggle = (id: string) => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(toggleFavorite(parseFavorites(read() || null), id)));
    } catch {
      // Private mode or blocked storage: favourites are a convenience only.
    }
    listeners.forEach((l) => l());
  };
  return [ids, toggle];
}

export function FavoriteButton({ postId }: { postId: string }) {
  const t = useTranslations('Favorites');
  const [ids, toggle] = useFavorites();
  const saved = ids.includes(postId);
  return (
    <button
      type="button"
      aria-pressed={saved}
      onClick={() => toggle(postId)}
      className={`inline-flex min-h-12 items-center gap-2 rounded-pill border px-6 text-ui font-semibold transition-[transform,colors] duration-200 ease-editorial active:scale-[0.97] print:hidden ${
        saved ? 'border-terracotta bg-terracotta-tint text-terracotta-deep' : 'border-edge bg-paper hover:border-charcoal'
      }`}
    >
      <span aria-hidden>{saved ? '♥' : '♡'}</span>
      {saved ? t('saved') : t('save')}
    </button>
  );
}
