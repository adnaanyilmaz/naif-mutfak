'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { EditorialImage } from '@/components/media/EditorialImage';
import { Link } from '@/i18n/navigation';
import { z } from 'zod';
import { findCategory } from '@/services/content/category';
import { useFavorites } from './FavoriteButton';

/** Only the fields this list renders; the response is validated before use. */
const responseSchema = z.object({
  cards: z.array(z.object({ id: z.string(), slug: z.string(), title: z.string(), category: z.string(), imageUrl: z.string().nullable(), imageAlt: z.string() })),
});
type Card = z.infer<typeof responseSchema>['cards'][number];

type State = { kind: 'loading' } | { kind: 'ready'; cards: Card[] } | { kind: 'error' };

export function FavoritesList() {
  const t = useTranslations('Favorites');
  const tc = useTranslations('Categories');
  const locale = useLocale();
  const [ids, toggle] = useFavorites();
  const key = ids.join(',');
  const categoryLabel = (value: string) => {
    const k = findCategory(value);
    return k ? tc(k) : '';
  };
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    if (!key) return;
    const ctrl = new AbortController();
    fetch(`/api/recipes/cards?locale=${locale}&ids=${encodeURIComponent(key)}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((body: unknown) => setState({ kind: 'ready', cards: responseSchema.parse(body).cards }))
      .catch((err: unknown) => {
        if (!(err instanceof DOMException && err.name === 'AbortError')) setState({ kind: 'error' });
      });
    return () => ctrl.abort();
  }, [key, locale]);

  if (!key) return <p className="mt-10 max-w-content text-stone">{t('empty')}</p>;
  if (state.kind === 'error') return <p className="mt-10 text-danger">{t('error')}</p>;
  if (state.kind === 'loading') return <p className="mt-10 text-muted">{t('loading')}</p>;

  // Cards for ids still stored but no longer published are simply absent.
  const cards = state.cards.filter((c) => ids.includes(c.id));
  if (cards.length === 0) return <p className="mt-10 max-w-content text-stone">{t('empty')}</p>;

  return (
    <ul className="mt-8 grid gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3 xl:grid-cols-4">
      {cards.map((c) => (
        <li key={c.id} className="flex flex-col rounded-[1.25rem] border border-hairline bg-paper p-2 shadow-card">
          <Link href={`/blog/${c.slug}`} className="group block rounded-2xl">
            <EditorialImage src={c.imageUrl} alt={c.imageAlt} aspect="aspect-[4/3]" category={c.category} zoom radius="rounded-2xl" />
            <span className="mt-3 block px-2 text-[0.75rem] font-semibold text-terracotta-deep">{categoryLabel(c.category)}</span>
            <span className="mt-1 block px-2 font-display text-[1.125rem] leading-snug font-bold group-hover:text-terracotta-deep">{c.title}</span>
          </Link>
          <button
            type="button"
            onClick={() => toggle(c.id)}
            className="mt-auto ms-2 mb-1 inline-flex min-h-11 items-center self-start text-ui font-semibold text-stone hover:text-danger"
          >
            {t('remove')}
          </button>
        </li>
      ))}
    </ul>
  );
}
