import type { gsap as Gsap } from 'gsap';

type Timeline = gsap.core.Timeline;

function piece(scene: HTMLElement, name: string) {
  const element = scene.querySelector<HTMLElement>(`[data-layer="${name}"]`);
  if (!element) throw new Error('Missing hero layer ' + name);
  return element;
}

function dissolve(tl: Timeline, from: Element, to: Element, start: number, duration: number) {
  tl.to(from, { opacity: 0, duration, ease: 'sine.inOut' }, start)
    .fromTo(to, { opacity: 0 }, { opacity: 1, duration, ease: 'sine.inOut' }, start);
}

function pastry(tl: Timeline, scene: HTMLElement, first: boolean) {
  const base = first ? 'yufka' : 'filo';
  const tray = scene.querySelector('[data-tray]');
  if (!tray) return;
  tl.set(piece(scene, base), { opacity: 1 }, 0);
  const leaves = scene.querySelectorAll(`[data-layer="${base}-leaf"]`);
  const starts = first ? [0.05, 0.31, 1.15] : [0, 0.05, 0.1, 0.4, 0.45];
  leaves.forEach((leaf, i) => {
    tl.fromTo(leaf, {
      yPercent: -(first ? 35 : 45 - 6 * i) / 4.54, scaleY: 0.94, rotation: i % 2 ? -2 : 2,
    }, {
      opacity: 1, yPercent: 0, scaleY: 1, rotation: 0,
      duration: first ? 0.34 : 0.1, ease: 'power2.out',
    }, starts[i]);
  });
  const order = first ? [0, 2, 1] : [0, 1, 2];
  order.forEach((n, i) => {
    const pass = piece(scene, (first ? 'cheese' : 'walnut') + n);
    tl.fromTo(pass, { yPercent: -12 / 4.54 }, {
      opacity: 1, yPercent: 0, duration: first ? 0.24 : 0.1, ease: 'sine.out',
    }, first ? 0.65 + i * 0.13 : 0.2 + i * 0.05);
  });
  tl.to(piece(scene, first ? 'wash' : 'score'), {
    opacity: 1, duration: first ? 0.35 : 0.09, ease: 'sine.inOut',
  }, first ? 1.45 : 0.51);
  dissolve(tl, tray, piece(scene, first ? 'borek' : 'baklava'), first ? 1.8 : 0.6, first ? 0.5 : 0.18);
  if (first) {
    const glow = scene.querySelector('[data-glow]');
    tl.fromTo(glow, { scale: 0.86 }, { opacity: 1, scale: 1, duration: 0.2 }, 1.8)
      .to(glow, { opacity: 0, scale: 1.08, duration: 0.3 }, 2);
  } else {
    const pour = piece(scene, 'pour');
    tl.fromTo(pour, { xPercent: -16500 / 86 }, {
      xPercent: 16500 / 86, duration: 0.18, ease: 'sine.inOut',
    }, 0.78)
      .to(pour, { opacity: 1, duration: 0.025 }, 0.78)
      .to(pour, { opacity: 0, duration: 0.025 }, 0.935);
  }
}

function bread(tl: Timeline, scene: HTMLElement) {
  for (const index of [0, 1, 2]) {
    const bend = piece(scene, 'bend' + index);
    const join = piece(scene, 'join' + index);
    const proof = piece(scene, 'proof' + index);
    const baked = piece(scene, 'acma' + index);
    tl.fromTo(bend, { rotation: -6 }, { opacity: 1, rotation: 0, duration: 0.19 }, index === 2 ? 0.06 : 0)
      .to(bend, { scaleX: 0.94, duration: 0.2 }, 0.25);
    dissolve(tl, bend, join, 0.25, 0.2);
    tl.to(join, { scale: 338 / 302, duration: 0.25 }, 0.45)
      .fromTo(proof, { scale: 302 / 338 }, { scale: 1, duration: 0.25 }, 0.45);
    dissolve(tl, join, proof, 0.45, 0.25);
    tl.to(proof, { scale: 368 / 338, duration: 0.2 }, 0.7)
      .fromTo(baked, { scale: 338 / 368 }, { scale: 1, duration: 0.2 }, 0.7);
    dissolve(tl, proof, baked, 0.7, 0.2);
  }
}

export function assemble(gsap: typeof Gsap, scene: HTMLElement) {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'sine.inOut' } });
  const first = scene.dataset.dish === 'borek';
  if (scene.dataset.dish === 'acma') bread(tl, scene);
  else pastry(tl, scene, first);
  if (first) {
    tl.fromTo([piece(scene, 'contact'), scene.querySelector('[data-tray]')], { opacity: 0 },
      { opacity: 1, duration: 0.25 }, 0);
  } else {
    tl.set({}, {}, 1);
  }
  return tl;
}
