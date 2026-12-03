'use client';

import { useCallback, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { Link } from '@/i18n/navigation';

interface CategoryTabsProps {
  items: ReadonlyArray<{ href: string; label: string; active: boolean }>;
  navLabel: string;
}

/** Last indicator geometry, so the underline can slide from the previous tab after a page navigation. */
const STORAGE_KEY = 'nm:category-tabs';
const BASE_WIDTH = 100; // indicator's layout width in px; real width comes from scaleX
interface Geometry {
  x: number;
  w: number;
  scroll: number;
}

function readStored(): Geometry | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const v: unknown = JSON.parse(raw);
    if (typeof v === 'object' && v !== null && 'x' in v && 'w' in v && 'scroll' in v) {
      const { x, w, scroll } = v;
      if (typeof x === 'number' && typeof w === 'number' && typeof scroll === 'number') return { x, w, scroll };
    }
  } catch {
    // storage unavailable: no slide, indicator just appears under the active tab
  }
  return null;
}

function store(g: Geometry) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(g));
  } catch {
    // ignore
  }
}

/**
 * Category tabs (DESIGN.md › Category Tabs): one horizontally scrolling row of real links, with a single 3px
 * terracotta indicator that slides (transform only, 300ms standard easing) to the active tab. Geometry is
 * measured physically (getBoundingClientRect + scrollLeft) and applied with a physical `left: 0` anchor, which
 * is direction-agnostic, so the same math works in RTL. Without JS the active tab keeps a static underline.
 */
export function CategoryTabs({ items, navLabel }: CategoryTabsProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);

  const measure = useCallback((link: HTMLElement): Geometry | null => {
    const list = listRef.current;
    if (!list) return null;
    const l = list.getBoundingClientRect();
    const a = link.getBoundingClientRect();
    return { x: a.left - l.left + list.scrollLeft, w: a.width, scroll: list.scrollLeft };
  }, []);

  const place = useCallback((g: Geometry, animate: boolean) => {
    const bar = barRef.current;
    if (!bar) return;
    bar.style.transition = animate ? '' : 'none';
    bar.style.transform = `translateX(${g.x}px) scaleX(${g.w / BASE_WIDTH})`;
  }, []);

  useLayoutEffect(() => {
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !active) return;

    const previous = readStored();
    if (previous) {
      list.scrollLeft = previous.scroll;
      place(previous, false);
    }
    // Bring the active tab to the middle of the strip (instant: the page just loaded).
    const centerShift = active.getBoundingClientRect().left + active.offsetWidth / 2 - (list.getBoundingClientRect().left + list.clientWidth / 2);
    list.scrollLeft += centerShift;

    const target = measure(active);
    if (!target) return;
    if (previous) {
      void barRef.current?.offsetWidth; // commit the start position before transitioning
    }
    place(target, previous !== null);
    store(target);
    setReady(true);

    const onResize = () => {
      const g = measure(active);
      if (g) place(g, false);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [items, measure, place]);

  // Move the underline immediately on tap, before the next page arrives.
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    const g = measure(e.currentTarget);
    if (!g) return;
    place(g, true);
    store(g);
  };

  return (
    <nav aria-label={navLabel} className="relative mt-8 border-b border-hairline">
      <ul ref={listRef} className="relative scrollbar-none flex snap-x snap-proximity gap-1 overflow-x-auto">
        {items.map((item) => (
          <li key={item.href} className="snap-start">
            <Link
              href={item.href}
              aria-current={item.active ? 'page' : undefined}
              onClick={onClick}
              className={`relative flex min-h-12 items-center px-4 text-[0.9375rem] font-semibold whitespace-nowrap transition-colors duration-200 ease-editorial hover:text-charcoal ${
                item.active ? 'text-charcoal' : 'text-muted'
              } ${item.active && !ready ? 'shadow-[inset_0_-3px_0_var(--color-terracotta)]' : ''}`}
            >
              {item.label}
            </Link>
          </li>
        ))}
        {/* Physical `left: 0` on purpose: the translateX value is measured physically (see above). */}
        <span
          ref={barRef}
          aria-hidden
          style={{ left: 0, width: BASE_WIDTH, transformOrigin: '0 50%' }}
          className={`pointer-events-none absolute bottom-0 h-[3px] rounded-pill bg-terracotta transition-transform duration-300 ease-standard ${ready ? 'opacity-100' : 'opacity-0'}`}
        />
      </ul>
      {/* Fade at the end edge hints that the strip scrolls. */}
      <span aria-hidden className="pointer-events-none absolute end-0 bottom-0 h-full w-6 bg-gradient-to-l from-cream to-transparent rtl:bg-gradient-to-r" />
    </nav>
  );
}
