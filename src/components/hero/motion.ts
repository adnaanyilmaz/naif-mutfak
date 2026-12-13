import type { gsap as Gsap } from 'gsap';
import type { ScrollTrigger as Trigger } from 'gsap/ScrollTrigger';
import { INTRO_ATTR } from '@/components/intro/intro-gate';
import { changeAt, revealAt, sceneAt, steps } from './sequence';
import { assemble } from './assembly';

export function playStage(root: HTMLElement, gsap: typeof Gsap, ScrollTrigger: typeof Trigger, decoded: Promise<void>, fail: () => void) {
  const scenes = Array.from(root.querySelectorAll<HTMLElement>('[data-dish]'));
  const buttons = root.querySelectorAll<HTMLButtonElement>('[data-dish-button]');
  const viewport = root.querySelector<HTMLElement>('[data-viewport]');
  const [first] = scenes;
  if (!first || !viewport) return;

  const opening = assemble(gsap, first);
  opening.fromTo(first.querySelector('[data-copy]'), { opacity: 0, y: 16 },
    { opacity: 1, y: 0, ease: 'power2.out', duration: 0.3 }, 2.2);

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
    const recipe = assemble(gsap, next);
    scroll.add(recipe.duration(revealAt - changeAt).paused(false), at + changeAt)
      .fromTo(next.querySelector('[data-copy]'), { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.13, ease: 'power2.out' }, at + revealAt);
  }
  scroll.set({}, {}, steps.length - 1);

  let ready = false;
  let active = -1;
  function sync(time: number) {
    if (!ready) time = 0;
    scroll.time(time);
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
    if (current) current.inert = index === 0 ? opening.time() < 2.2 : time < index - 1 + revealAt;
  }

  first.inert = true;
  opening.eventCallback('onComplete', () => { first.inert = active !== 0; });
  const trigger = ScrollTrigger.create({
    trigger: root,
    start: () => 'top top+=' + parseFloat(getComputedStyle(viewport).insetBlockStart),
    end: () => '+=' + (root.offsetHeight - viewport.offsetHeight),
    onUpdate: (self) => sync(self.progress * (steps.length - 1)),
    onRefresh: (self) => sync(self.progress * (steps.length - 1)),
  });
  sync(trigger.progress * (steps.length - 1));

  const events = new AbortController();
  void decoded.then(() => {
    if (events.signal.aborted) return;
    ready = true;
    sync(trigger.progress * (steps.length - 1));
  }).catch(fail);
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
