import { INTRO_ATTR, INTRO_STORAGE_KEY } from './intro-gate';

/**
 * Runs while the HTML is parsed (before React hydrates) so the intro overlay shows from the first paint on a
 * first visit and never flashes for returning visitors. Mirrors `decideIntro`: sets `<html data-intro="play|still">`
 * or nothing. Without JS the attribute is never set and the overlay stays `display: none`.
 */
const SCRIPT = `(function(){try{
if(localStorage.getItem('${INTRO_STORAGE_KEY}')==='1')return;
document.documentElement.setAttribute('${INTRO_ATTR}',matchMedia('(prefers-reduced-motion: reduce)').matches?'still':'play');
setTimeout(function(){
var html=document.documentElement;
if(!html.hasAttribute('data-intro-mounted'))html.removeAttribute('${INTRO_ATTR}');
},4000);
}catch(e){}})();`;

export function IntroScript() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
