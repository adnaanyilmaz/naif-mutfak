'use client';

import type { gsap as Gsap } from 'gsap';
import { useEffect, useRef } from 'react';
import { Logo } from '@/components/layout/Logo';
import { IntroScenes } from './IntroScenes';
import { decideIntro, getBrowserStorage, hasSeenIntro, INTRO_ATTR, markIntroSeen } from './intro-gate';

/**
 * First-visit home intro: wheat field → harvest → mill → sieve → dough → oven → steaming bread → logo, ≤ 6s.
 *
 * Deliberate exception to DESIGN.md › Motion's "≤ 1s per animation" rule for the whole sequence; each single tween
 * stays ≤ 1s, eases out (no linear/bounce) and moves only transform/opacity. Visibility is driven by
 * `<html data-intro>` (set before hydration by IntroScript.tsx, see globals.css), so returning visitors never see
 * a flash. GSAP is loaded on demand, only when the intro actually plays.
 */

const EASE_OUT = 'power2.out';
const STILL_HOLD_MS = 1800;

function buildTimeline(gsap: typeof Gsap, root: HTMLElement, onComplete: () => void) {
  const scene = (name: string) => `[data-scene="${name}"]`;
  gsap.set('[data-scene]', { autoAlpha: 0 });
  gsap.set(scene('field'), { autoAlpha: 1 });
  gsap.set('[data-intro-logo]', { autoAlpha: 0, y: 12 });

  const tl = gsap.timeline({ defaults: { ease: EASE_OUT }, onComplete });
  const swap = (from: string, to: string, at: number) =>
    tl
      .to(scene(from), { autoAlpha: 0, duration: 0.3 }, at)
      .fromTo(scene(to), { autoAlpha: 0, scale: 0.96, transformOrigin: '50% 50%' }, { autoAlpha: 1, scale: 1, duration: 0.3 }, at);

  // 1 · Field sways in the wind, the sickle passes and the stalks fall.
  tl.fromTo('.nm-stalk', { rotation: -5, transformOrigin: '50% 100%' }, { rotation: 5, duration: 0.4, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0);
  tl.fromTo('.nm-sickle', { x: 0, rotation: -20 }, { x: 470, rotation: 10, duration: 0.6, ease: 'power1.inOut' }, 0.75);
  tl.to('.nm-stalk', { rotation: 78, duration: 0.3, stagger: 0.055 }, 0.82);

  // 2 · Mill sails turn, flour puffs out.
  swap('field', 'mill', 1.45);
  tl.fromTo('.nm-sails', { rotation: 0 }, { rotation: 360, svgOrigin: '160 134', duration: 0.95, ease: 'power1.inOut' }, 1.5);
  tl.fromTo('.nm-puff', { scale: 0, autoAlpha: 0, transformOrigin: '50% 50%' }, { scale: 1, autoAlpha: 1, duration: 0.3, stagger: 0.12 }, 1.9);

  // 3 · Sieve shakes, flour falls into the bowl.
  swap('mill', 'sieve', 2.45);
  tl.fromTo('.nm-sieve', { x: -6 }, { x: 6, duration: 0.1, ease: 'sine.inOut', yoyo: true, repeat: 5 }, 2.5);
  tl.fromTo('.nm-flour', { y: 0, autoAlpha: 1 }, { y: 88, autoAlpha: 0, duration: 0.45, ease: 'power1.in', stagger: 0.03 }, 2.55);
  tl.fromTo('.nm-pile', { scaleY: 0.3, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 0.6 }, 2.6);

  // 4 · Hands knead, then the dough rises.
  swap('sieve', 'dough', 3.2);
  tl.fromTo('.nm-hands', { y: 0 }, { y: 14, duration: 0.14, ease: 'sine.inOut', yoyo: true, repeat: 3 }, 3.3);
  tl.fromTo(
    '.nm-dough',
    { scaleX: 1, scaleY: 1, transformOrigin: '50% 100%' },
    { scaleX: 1.06, scaleY: 0.88, duration: 0.14, ease: 'sine.inOut', yoyo: true, repeat: 3 },
    3.3,
  );
  tl.to('.nm-hands', { y: -20, autoAlpha: 0, duration: 0.2 }, 3.86);
  tl.to('.nm-dough', { scale: 1.22, duration: 0.4 }, 3.86);

  // 5 · Oven fire flickers, smoke rises.
  swap('dough', 'oven', 4.2);
  tl.fromTo('.nm-flames', { scaleY: 0.75, transformOrigin: '50% 100%' }, { scaleY: 1.1, duration: 0.1, ease: 'sine.inOut', yoyo: true, repeat: 5 }, 4.25);
  tl.fromTo('.nm-glow', { opacity: 0.3 }, { opacity: 0.8, duration: 0.1, ease: 'sine.inOut', yoyo: true, repeat: 5 }, 4.25);
  tl.fromTo('.nm-smoke', { y: 0, autoAlpha: 0 }, { y: -18, autoAlpha: 1, duration: 0.5, stagger: 0.1 }, 4.3);

  // 6 · Bread comes out steaming, the logo appears.
  swap('oven', 'final', 4.85);
  tl.fromTo('.nm-bread', { scale: 0.9, transformOrigin: '50% 100%' }, { scale: 1, duration: 0.4 }, 4.85);
  tl.fromTo('.nm-steam', { y: 8, autoAlpha: 0 }, { y: -6, autoAlpha: 1, duration: 0.5, stagger: 0.12 }, 5.0);
  tl.to('[data-intro-logo]', { autoAlpha: 1, y: 0, duration: 0.4 }, 5.05);

  // Hand over to the page (ends at 5.95s).
  tl.to(root, { autoAlpha: 0, duration: 0.35 }, 5.6);
  return tl;
}

export function HomeIntro({ skipLabel }: { skipLabel: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    const root = rootRef.current;
    const html = document.documentElement;
    const storage = getBrowserStorage();
    const mode = decideIntro({
      seen: hasSeenIntro(storage),
      reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
    if (mode === 'skip' || !root) {
      html.removeAttribute(INTRO_ATTR);
      return;
    }
    html.setAttribute(INTRO_ATTR, mode);
    html.setAttribute('data-intro-mounted', '');

    let disposed = false;
    let stopAnimation: () => void = () => undefined;
    const close = () => {
      disposed = true;
      stopAnimation();
      html.removeAttribute(INTRO_ATTR);
      html.removeAttribute('data-intro-mounted');
    };
    // Seen is recorded only when the intro ends or is skipped (keeps dev StrictMode's double effect from eating it).
    const finish = () => {
      if (disposed) return;
      markIntroSeen(storage);
      close();
    };
    skipRef.current = finish;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish();
    };
    window.addEventListener('keydown', onKey);

    if (mode === 'still') {
      // Reduced motion: final frame only, then a single 150ms fade (DESIGN.md › Reduced motion).
      let fade: Animation | null = null;
      const timer = window.setTimeout(() => {
        fade = root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'forwards' });
        fade.onfinish = finish;
      }, STILL_HOLD_MS);
      stopAnimation = () => {
        window.clearTimeout(timer);
        fade?.cancel();
      };
    } else {
      const timeout = window.setTimeout(finish, 4000);
      stopAnimation = () => window.clearTimeout(timeout);
      void import('gsap').then(({ gsap }) => {
        if (disposed) return;
        window.clearTimeout(timeout);
        const ctx = gsap.context(() => {
          buildTimeline(gsap, root, finish);
        }, root);
        stopAnimation = () => ctx.revert();
      }).catch(finish);
    }

    return () => {
      window.removeEventListener('keydown', onKey);
      if (!disposed) close();
    };
  }, []);

  return (
    <div ref={rootRef} className="nm-intro fixed inset-0 z-[100] flex-col items-center justify-center gap-5 bg-cream px-6">
      <button
        type="button"
        onClick={() => skipRef.current()}
        className="absolute end-4 top-[max(1rem,env(safe-area-inset-top))] inline-flex min-h-11 min-w-11 items-center justify-center rounded-pill border border-edge bg-paper px-5 text-ui font-semibold text-charcoal transition-colors duration-200 hover:border-charcoal"
      >
        {skipLabel}
      </button>
      <div className="w-[min(82vw,54vh,26rem)]">
        <IntroScenes />
      </div>
      <div data-intro-logo="">
        <Logo size={56} />
      </div>
    </div>
  );
}
