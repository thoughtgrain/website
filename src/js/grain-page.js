/**
 * grain-page.js: puts the grain behind every page's title.
 *
 * Any page with an <h1> gets the finished pattern, which never moves. A page
 * with `data-grain="play"` on <main>, the home page, gets the opening too, once
 * per visit, and its lines can be plucked afterwards. It also gets a button that
 * pauses the lines, and the choice is remembered.
 *
 * The pattern comes from the title, so pages look different. It's decoration:
 * the page is complete without it, and it stands in for the paper flecks only
 * once it has been drawn. Readers who ask for reduced motion get the finished
 * pattern, and nothing answers the pointer.
 */
import { ready } from './ready.js';

const SEEN = 'tg-grain-seen';
const PAUSED = 'tg-grain-paused';
const FONT_WAIT = 600; // ms; the grain fits the title's shape, but never holds out for a slow font
const TEXT = 'p, h2, h3, h4, h5, ul, ol, dl, pre, blockquote, figure, nav, aside, a, .kicker, .operator-mast__title';

/** True the first time in a visit. Without storage, the opening plays every time. */
function firstTime() {
  try {
    if (sessionStorage.getItem(SEEN)) return false;
    sessionStorage.setItem(SEEN, '1');
  } catch (e) { /* storage is blocked */ }
  return true;
}

const wasPaused = () => {
  try { return localStorage.getItem(PAUSED) === '1'; } catch (e) { return false; }
};
const remember = (paused) => {
  try {
    if (paused) localStorage.setItem(PAUSED, '1'); else localStorage.removeItem(PAUSED);
  } catch (e) { /* storage is blocked, so the choice lasts for this page */ }
};

/** The button that stops the lines answering the pointer. Its words say what pressing it does. */
function pauseButton(onChange) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'grain-pause';
  let paused = wasPaused();
  const label = () => {
    button.innerHTML = `<svg aria-hidden="true" viewBox="0 0 12 12" fill="currentColor"><path d="${paused ? 'M3 1.5v9l7.5-4.5z' : 'M2.5 1.5h2.5v9H2.5zM7 1.5h2.5v9H7z'}"/></svg><span>${paused ? 'Resume lines' : 'Pause lines'}</span>`;
  };
  label();
  button.addEventListener('click', () => {
    paused = !paused;
    remember(paused);
    label();
    onChange(paused);
  });
  return { button, isPaused: () => paused };
}

ready(async () => {
  const main = document.getElementById('main');
  const title = main && main.querySelector('h1');
  if (!title) return;

  // The grain bends around the title, and the small line above it if there is one.
  const above = title.previousElementSibling;
  const knot = above && /kicker|meta/.test(above.className) ? [above, title] : [title];

  // Its own file, so it never holds up the scripts a page needs.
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
  const pause = plays && hero
    ? pauseButton((paused) => { if (paused) pattern.pause(); else pattern.resume(); })
    : null;
  if (pause) hero.prepend(pause.button);

  const pattern = grain(canvas, {
    knot,
    quiet: [...main.querySelectorAll(TEXT)].filter((el) => !knot.includes(el)).concat(pause ? pause.button : []),
    height: plays && hero
      ? () => hero.getBoundingClientRect().bottom - top() + 60
      : () => title.getBoundingClientRect().bottom - top() + 190,
    seed: title.textContent,
    spacing: plays ? 15 : 9,
    pluck: plays,
  });

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const asleep = () => !plays || calm.matches || Boolean(pause && pause.isPaused());
  // With reduced motion there's nothing to pause.
  const offer = () => { if (pause) pause.button.hidden = calm.matches; };
  offer();
  if (!asleep() && firstTime()) pattern.play();
  else pattern.settle(asleep());
  document.body.classList.add('has-grain');

  calm.addEventListener('change', () => { offer(); pattern.settle(asleep()); });
  new MutationObserver(pattern.redraw)
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
});
