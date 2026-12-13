import type { gsap as Gsap } from 'gsap';
import type { ScrollTrigger as Trigger } from 'gsap/ScrollTrigger';
import { INTRO_ATTR } from '@/components/intro/intro-gate';
import { changeAt, dropPose, revealAt, sceneAt, steps } from './sequence';

function assemble(gsap: typeof Gsap, timeline: gsap.core.Timeline, scene: HTMLElement, first: boolean, start: number) {
  const pieces = scene.querySelectorAll<HTMLElement>('[data-layer]:not(:first-child)');
  const topping = scene.dataset.dish === 'pizza';
  const duration = first ? 0.42 : topping ? 0.17 : 0.15;
  const stagger = first ? 0.34 : (0.44 - duration) / (pieces.length - 1);
  pieces.forEach((piece, index) => {
    const at = start + index * stagger;
    gsap.set(piece, { ...dropPose(index, topping), opacity: 0, y: '-78vh' });
    timeline
      .to(piece, { opacity: 1, duration: duration * 0.45, ease: 'sine.out' }, at)
      .to(piece, {
        xPercent: 0, y: 0, rotationX: 0, rotationY: 0, rotation: 0,
        ease: 'power1.in', duration,
      }, at)
      .to(piece, { scaleY: 0.94, scaleX: 1.02, duration: duration * 0.15, ease: 'sine.out' }, at + duration)
      .to(piece, { scaleY: 1, scaleX: 1, duration: duration * 0.27, ease: 'power2.out' }, at + duration * 1.15);
  });
  const copy = scene.querySelector('[data-copy]');
  gsap.set(copy, { opacity: 0, y: 16 });
  timeline.to(copy, { opacity: 1, y: 0, ease: 'power2.out', duration: first ? 0.4 : 0.13 }, first ? 2.1 : start - 0.32 + revealAt);
}

function flare(timeline: gsap.core.Timeline) {
  timeline
    .fromTo('[data-glow]', { scale: 0.72 }, { opacity: 1, scale: 1.15, duration: 0.2 }, 1.53)
    .to('[data-glow]', { opacity: 0, scale: 1.28, duration: 0.33 }, 1.73)
    .to('[data-ember]', { opacity: 1, duration: 0.15, stagger: 0.012 }, 1.54)
    .to('[data-ember]', {
      xPercent: (i: number) => (i % 2 ? 1 : -1) * (200 + i * 35),
      yPercent: (i: number) => -900 - (i * 277) % 1500,
      rotation: (i: number) => i % 2 ? 36 : -42,
      duration: 0.55, stagger: 0.012, ease: 'power1.out',
    }, 1.54)
    .to('[data-ember]', { opacity: 0, duration: 0.29, stagger: 0.012 }, 1.8);
}

export function playStage(root: HTMLElement, gsap: typeof Gsap, ScrollTrigger: typeof Trigger) {
  const scenes = Array.from(root.querySelectorAll<HTMLElement>('[data-dish]'));
  const buttons = root.querySelectorAll<HTMLButtonElement>('[data-dish-button]');
  const viewport = root.querySelector<HTMLElement>('[data-viewport]');
  const [first] = scenes;
  if (!first || !viewport) return;

  const opening = gsap.timeline({ paused: true });
  assemble(gsap, opening, first, true, 0.12);
  flare(opening);

  const scroll = gsap.timeline({ paused: true });
  for (const step of steps.slice(1)) {
    const previous = scenes[step - 1];
    const next = scenes[step];
    if (!previous || !next) continue;
    const at = step - 1;
    gsap.set(next, { opacity: 0, yPercent: 24 });
    scroll
      .to(previous, { opacity: 0, yPercent: -48, duration: 0.24, ease: 'sine.inOut' }, at + 0.06)
      .to(next, { opacity: 1, yPercent: 0, duration: 0.17, ease: 'power2.out' }, at + changeAt - 0.04);
    assemble(gsap, scroll, next, false, at + 0.32);
  }
  scroll.set({}, {}, steps.length - 1);

  let active = -1;
  function sync(time: number) {
    const index = sceneAt(time);
    if (time > 0.06 && opening.progress() < 1) opening.progress(1).pause();
    if (index !== active) {
      active = index;
      scenes.forEach((scene, i) => {
        if (i === index) buttons[i]?.setAttribute('aria-current', 'true');
        else buttons[i]?.removeAttribute('aria-current');
        scene.inert = i !== index;
      });
    }
    const current = scenes[index];
    if (current) current.inert = index === 0 ? opening.time() < 2.1 : time < index - 1 + revealAt;
  }

  first.inert = true;
  opening.eventCallback('onComplete', () => { first.inert = active !== 0; });
  const trigger = ScrollTrigger.create({
    trigger: root,
    start: () => 'top top+=' + parseFloat(getComputedStyle(viewport).insetBlockStart),
    end: () => '+=' + (root.offsetHeight - viewport.offsetHeight),
    animation: scroll,
    scrub: true,
    onUpdate: (self) => sync(self.progress * (steps.length - 1)),
    onRefresh: (self) => sync(self.progress * (steps.length - 1)),
  });
  sync(trigger.progress * (steps.length - 1));

  const events = new AbortController();
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      opening.progress(1).pause();
      window.scrollTo({ top: trigger.start + (trigger.end - trigger.start) * index / (steps.length - 1), behavior: 'smooth' });
    }, { signal: events.signal });
  });

  const html = document.documentElement;
  const observer = new MutationObserver(start);
  function start() {
    if (html.hasAttribute(INTRO_ATTR)) return;
    observer.disconnect();
    if (opening.progress() < 1) opening.play();
  }
  observer.observe(html, { attributes: true, attributeFilter: [INTRO_ATTR] });
  start();

  return () => {
    observer.disconnect();
    events.abort();
    scenes.forEach((scene) => { scene.inert = false; });
    buttons.forEach((button) => button.removeAttribute('aria-current'));
  };
}
