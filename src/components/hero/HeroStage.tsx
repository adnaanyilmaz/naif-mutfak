'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { playStage } from './motion';
import styles from './hero.module.css';

// Short landscape screens and high zoom need space for the copy to grow naturally.
const QUERY = '(prefers-reduced-motion: no-preference) and (min-width: 350px) and ' +
  '((min-height: 720px) or ((min-width: 48rem) and (min-height: 640px)))';
const TIMEOUT = 4000;

// Scope the pre-paint gate to this instance, including during streamed navigation.
// The timer also restores all three sections if React never hydrates.
const SCRIPT = `(function(){
var el=document.currentScript.parentElement;
if(!matchMedia('${QUERY}').matches)return;
el.dataset.mode='pending';
setTimeout(function(){
if(el.dataset.mode==='pending'&&!el.dataset.hydrated){
el.removeAttribute('data-mode');el.dataset.expired='true';
}
},${TIMEOUT});
})();`;

// Intermediate images have no URL in static markup. Keep decoded sources alive
// until the stage is disposed, including repeated leaves sharing one URL.
async function decodeScenes(scenes: HTMLElement[], sources: Map<string, HTMLImageElement>) {
  await Promise.all(scenes.map(async scene => {
    const raw = Array.from(scene.querySelectorAll<HTMLElement>('[data-raw]'));
    const images = Array.from(scene.querySelectorAll('img'));
    for (const layer of raw) {
      const url = `/images/hero/${layer.dataset.layer}.webp`;
      let source = sources.get(url);
      if (!source) {
        source = new Image();
        source.src = url;
        sources.set(url, source);
        images.push(source);
      }
      layer.style.backgroundImage = `url("${url}")`;
    }
    await Promise.all(images.map(image => image.decode()));
  }));
}

function enhance(root: HTMLElement) {
  root.dataset.mode = 'pending';
  const [first, ...rest] = root.querySelectorAll<HTMLElement>('[data-dish]');
  const sources = new Map<string, HTMLImageElement>();
  let disposed = false;
  let context: gsap.Context | undefined;
  function dispose() {
    if (disposed) return;
    disposed = true;
    window.clearTimeout(timer);
    context?.revert();
    sources.clear();
    root.querySelectorAll<HTMLElement>('[data-raw]').forEach(layer => layer.style.removeProperty('background-image'));
    delete root.dataset.mode;
  }
  const timer = window.setTimeout(dispose, TIMEOUT);

  void Promise.all([import('gsap'), import('gsap/ScrollTrigger'), decodeScenes(first ? [first] : [], sources)]).then(([{ gsap }, { ScrollTrigger }]) => {
    if (disposed) return;
    const decoded = decodeScenes(rest, sources).then(() => window.clearTimeout(timer));
    gsap.registerPlugin(ScrollTrigger);
    context = gsap.context(() => {}, root);
    context.add(() => playStage(root, gsap, ScrollTrigger, decoded, dispose));
    root.dataset.mode = 'ready';
  }).catch(dispose);

  return dispose;
}

export function HeroStage({ children }: { children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = stage.current;
    if (!root || root.dataset.expired) return;
    root.dataset.hydrated = 'true';
    const query = window.matchMedia(QUERY);
    let stop: (() => void) | undefined;
    function update() {
      if (!root) return;
      stop?.();
      delete root.dataset.mode;
      if (query.matches) stop = enhance(root);
    }
    update();
    query.addEventListener('change', update);
    return () => {
      query.removeEventListener('change', update);
      stop?.();
    };
  }, []);

  return (
    <div ref={stage} className={styles.stage} suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
      <div className={styles.viewport} data-viewport="">{children}</div>
    </div>
  );
}
