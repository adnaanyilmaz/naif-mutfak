/**
 * Fade-up reveal for `[data-reveal]` elements (DESIGN.md › Motion), as a plain inline script so it runs before
 * React hydrates and never touches element attributes (no hydration mismatch): it only sets
 * `<html data-reveal-ready>` and animates with the Web Animations API (transform + opacity only).
 *
 * - Skipped under `prefers-reduced-motion: reduce` or without IntersectionObserver → content stays visible.
 * - Elements entering together are staggered by 60ms, capped at 300ms (total ≤ 700ms).
 * - A MutationObserver picks up cards added by client-side navigation.
 */
const SCRIPT = `(function(){
var d=document.documentElement;
if(!('IntersectionObserver' in window)||!Element.prototype.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
d.setAttribute('data-reveal-ready','');
var seen=new WeakSet();
var io=new IntersectionObserver(function(entries){
  var i=0;
  entries.forEach(function(e){
    if(!e.isIntersecting)return;
    io.unobserve(e.target);
    var rise=e.target.getAttribute('data-reveal')==='soft'?'8px':'16px';
    e.target.animate([{opacity:0,transform:'translateY('+rise+')'},{opacity:1,transform:'none'}],
      {duration:400,delay:Math.min(i++,5)*60,easing:'cubic-bezier(0.2,0.7,0.2,1)',fill:'forwards'});
  });
},{threshold:0.15,rootMargin:'0px 0px -5% 0px'});
function watch(el){if(!seen.has(el)){seen.add(el);io.observe(el);}}
function scan(root){if(root.matches&&root.matches('[data-reveal]'))watch(root);if(root.querySelectorAll)root.querySelectorAll('[data-reveal]').forEach(watch);}
function start(){
  scan(document);
  new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(function(n){if(n.nodeType===1)scan(n);});});})
    .observe(document.body,{childList:true,subtree:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();`;

export function RevealScript() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
