import type { gsap as Gsap } from 'gsap';
import { INTRO_ATTR } from '@/components/intro/intro-gate';

export function playOpening(root: HTMLElement, gsap: typeof Gsap) {
  const opening = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } });
  const tray = root.querySelector('[data-tray]');
  const glow = root.querySelector('[data-glow]');
  const copy = root.querySelector<HTMLElement>('[data-copy]');
  if (!tray || !glow || !copy) throw new Error('Missing hero markup');

  function piece(name: string) {
    const element = root.querySelector<HTMLElement>('[data-layer="' + name + '"]');
    if (!element) throw new Error('Missing hero layer ' + name);
    return element;
  }

  opening.set(piece('yufka'), { opacity: 1 }, 0);
  const starts = [0.05, 0.31, 1.15];
  root.querySelectorAll('[data-layer="yufka-leaf"]').forEach((leaf, i) => {
    opening.fromTo(leaf, {
      yPercent: -35 / 4.54, scaleY: 0.94, rotation: i % 2 ? -2 : 2,
    }, {
      opacity: 1, yPercent: 0, scaleY: 1, rotation: 0, duration: 0.34, ease: 'power2.out',
    }, starts[i]);
  });
  [0, 2, 1].forEach((n, i) => {
    opening.fromTo(piece('cheese' + n), { yPercent: -12 / 4.54 }, {
      opacity: 1, yPercent: 0, duration: 0.24, ease: 'sine.out',
    }, 0.65 + i * 0.13);
  });
  opening.to(piece('wash'), { opacity: 1, duration: 0.35 }, 1.45)
    .to(tray, { opacity: 0, duration: 0.5 }, 1.8)
    .fromTo(piece('borek'), { opacity: 0 }, { opacity: 1, duration: 0.5 }, 1.8)
    .fromTo(glow, { scale: 0.86 }, { opacity: 1, scale: 1, duration: 0.2 }, 1.8)
    .to(glow, { opacity: 0, scale: 1.08, duration: 0.3 }, 2)
    .fromTo([piece('contact'), tray], { opacity: 0 }, { opacity: 1, duration: 0.25 }, 0)
    .fromTo(copy, { opacity: 0, y: 16 }, { opacity: 1, y: 0, ease: 'power2.out', duration: 0.3 }, 2.2);

  copy.inert = true;
  opening.eventCallback('onComplete', () => { copy.inert = false; });

  const html = document.documentElement;
  const observer = new MutationObserver(start);
  function start() {
    if (html.hasAttribute(INTRO_ATTR)) return;
    observer.disconnect();
    opening.play();
  }
  observer.observe(html, { attributes: true, attributeFilter: [INTRO_ATTR] });
  start();

  return () => {
    observer.disconnect();
    copy.inert = false;
  };
}
