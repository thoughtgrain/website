/**
 * grain-page.js: puts the grain behind the pages that ask for it.
 *
 * A page asks with `data-grain` on <main>, and marks what the grain bends
 * around with `data-grain-knot`:
 *
 * - data-grain="play": the opening plays once per visit, then the lines can be
 *   plucked. The home page.
 * - data-grain="still": the finished pattern, which never moves. Reading pages.
 *
 * The pattern comes from the title, so every page has its own. It's decoration:
 * the page is complete without it, and it stands in for the paper flecks only
 * once it has been drawn. Readers who ask for reduced motion get the finished
 * pattern, and nothing answers the pointer.
 */
import { ready } from './ready.js';

const SEEN = 'tg-grain-seen';
const FONT_WAIT = 600; // ms; the grain fits the title's shape, but never holds out for a slow font
const TEXT = 'p, h2, h3, h4, h5, ul, ol, pre, blockquote, figure, nav, aside, .btn, .kicker';

/** True the first time in a visit. Without storage, the opening plays every time. */
function firstTime() {
  try {
    if (sessionStorage.getItem(SEEN)) return false;
    sessionStorage.setItem(SEEN, '1');
  } catch (e) { /* storage is blocked */ }
  return true;
}

ready(async () => {
  const main = document.querySelector('main[data-grain]');
  const knot = main ? [...main.querySelectorAll('[data-grain-knot]')] : [];
  if (!knot.length) return;

  // Its own file, so the other pages don't download it.
  const [{ grain }] = await Promise.all([
    import('./grain.js'),
    Promise.race([document.fonts.ready, new Promise((done) => setTimeout(done, FONT_WAIT))]),
  ]);

  const plays = main.dataset.grain === 'play';
  const canvas = document.createElement('canvas');
  canvas.className = 'grain';
  canvas.setAttribute('aria-hidden', 'true');
  main.prepend(canvas);

  const top = () => main.getBoundingClientRect().top;
  const hero = main.querySelector('.hero');
  const pattern = grain(canvas, {
    knot,
    quiet: [...main.querySelectorAll(TEXT)].filter((el) => !knot.includes(el)),
    height: plays && hero
      ? () => hero.getBoundingClientRect().bottom - top() + 60
      : () => knot[knot.length - 1].getBoundingClientRect().bottom - top() + 190,
    seed: main.querySelector('h1').textContent,
    spacing: plays ? 15 : 9,
    pluck: plays,
  });

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (plays && !calm.matches && firstTime()) pattern.play();
  else pattern.settle(!plays || calm.matches);
  document.body.classList.add('has-grain');

  calm.addEventListener('change', () => pattern.settle(!plays || calm.matches));
  new MutationObserver(pattern.redraw)
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
});
