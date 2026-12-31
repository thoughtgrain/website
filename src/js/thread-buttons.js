/**
 * thread-buttons.js: an experiment. Pill buttons fill with threads.
 *
 * On hover or keyboard focus, a handful of wavy threads draw across the button
 * from the left, a few milliseconds apart, the way the dots draw the grain
 * behind a page's title (grain.js). Then they thicken until they meet, and the
 * button is solid. The drawing is all CSS transitions (thread-buttons.css);
 * this only lays the threads in, once, sized to each button.
 *
 * The threads are decoration in an aria-hidden SVG behind the label, so the
 * button's name and role don't change. Without this script, or with forced
 * colours, the buttons keep their plain hover. With reduced motion they fill
 * at once, without the drawing.
 *
 * To end the experiment, remove the two imports: this file in enhancers.js,
 * and thread-buttons.css in main.jsx.
 */
import { ready } from './ready.js';

const BUTTONS = '.btn:not(.btn--link):not(.btn--primary), .site-nav__menu-btn';
const SVG = 'http://www.w3.org/2000/svg';
const GAP = 4.5; // px between threads; the fill closes these

// The same small hash grain.js uses, so a button's threads come from its label.
const random = (text) => {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5 | 0;
    const t = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
  };
};

/** Threads across a w by h box: gently wavy, never crossing, a little uneven. */
function threads(w, h, seed) {
  const rnd = random(seed || 'button');
  const count = Math.max(3, Math.round(h / GAP));
  const wave = { a: 0.6 + rnd() * 0.8, f: 0.05 + rnd() * 0.05, p: rnd() * 6.28 };
  const out = [];
  for (let i = 0; i < count; i++) {
    const y0 = (i + 0.5) * (h / count) + (rnd() - 0.5) * 0.8;
    const lean = (rnd() - 0.5) * 1.2;
    let d = '';
    for (let x = -4; x <= w + 4; x += 6) {
      const y = y0 + wave.a * Math.sin(x * wave.f + wave.p + i * 0.35) + lean * (x / w);
      d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(2)}`;
    }
    // Staggered like the dots: mostly top to bottom, with some out of turn.
    out.push({ d, delay: Math.round((i / count) * 70 + rnd() * 45) });
  }
  return { paths: out, solid: (h / count) * 1.35 };
}

/**
 * Threads for one button, sized to it. A button with no size yet (one inside
 * the closed menu) gets none, and no thread styles either, until it has one:
 * the label turns paper-coloured on hover, which only reads over the fill.
 */
function lay(btn) {
  const box = btn.getBoundingClientRect();
  if (!box.width || !box.height) return;
  const w = Math.round(box.width), h = Math.round(box.height);
  const { paths, solid } = threads(w, h, btn.textContent.trim());
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'threads');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.style.setProperty('--solid', `${solid.toFixed(2)}px`);
  for (const p of paths) {
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', p.d);
    path.setAttribute('pathLength', '1');
    path.style.setProperty('--delay', `${p.delay}ms`);
    svg.append(path);
  }
  const old = btn.querySelector(':scope > svg.threads');
  if (old) old.replaceWith(svg); else btn.prepend(svg);
  btn.dataset.threadsAt = `${w}x${h}`;
  btn.classList.add('has-threads');
}

ready(() => {
  const buttons = [...document.querySelectorAll(BUTTONS)];
  if (!buttons.length) return;
  // Laid in after the fonts, so the threads fit the button's final size.
  const go = () => {
    buttons.forEach(lay);
    // A button that changes size (a label that wraps, a new font, the menu
    // opening and showing its Close button) gets threads to fit.
    if (window.ResizeObserver) {
      const ro = new ResizeObserver((entries) => entries.forEach(({ target }) => {
        const r = target.getBoundingClientRect();
        if (target.dataset.threadsAt !== `${Math.round(r.width)}x${Math.round(r.height)}`) lay(target);
      }));
      buttons.forEach((btn) => ro.observe(btn));
    }
  };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(go, go); else go();
});
