// extras/captions.js - browser module: shows ONE caption chunk (1-2 words) at a time, popping in on the spoken word.
// Needs timeline.caps (written by extras/words.js). Highlighted words use the same yellow as the old captions.
//
//   import { makeCaptions } from './extras/captions.js';
//   const drawCaps = makeCaptions(document.getElementById('subtitle'), timeline.caps);
//   ... inside renderAtTime(t):  drawCaps(t);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const easeOutBack = (x) => { x = Math.min(1, Math.max(0, x)) - 1; return 1 + 2.70158 * x * x * x + 1.70158 * x * x; };

export function makeCaptions(el, caps) {
  el.style.transformOrigin = '50% 50%';
  return function draw(t) {
    const c = caps.find((c) => t >= c.s && t < c.e);
    if (!c) { el.innerHTML = ''; el.style.transform = 'scale(1)'; return; }
    el.innerHTML = c.words.map((w) => (w.hl ? '<span style="color:#FFE600">' + esc(w.w) + '</span>' : esc(w.w))).join(' ');
    const lt = t - c.s;
    el.style.transform = 'scale(' + (lt < 0.12 ? 0.82 + 0.18 * easeOutBack(lt / 0.12) : 1).toFixed(3) + ')';
  };
}
