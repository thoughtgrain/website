/**
 * thread-buttons.js: an experiment. Pill buttons fill with grain.
 *
 * On hover or keyboard focus, small dots dart in from loose positions and
 * draw wavy threads behind them, the way the dots draw the grain behind a
 * page's title (grain.js). The threads bend around the button's label, as
 * the grain bends around a title, and once they're all across they thicken
 * and close into a solid fill. Leaving runs it back, faster.
 *
 * Everything is drawn on a small aria-hidden canvas behind the label, made
 * the first time a button is hovered or focused, so the button's name and
 * role never change. Nothing runs between animations. Without this script,
 * or with forced colours, the buttons keep their plain hover. With reduced
 * motion they fill at once.
 *
 * To end the experiment, remove the two imports: this file in enhancers.js,
 * and thread-buttons.css in main.jsx.
 */
import { ready } from './ready.js';

const BUTTONS = '.btn:not(.btn--link):not(.btn--primary), .site-nav__menu-btn';

export const TIMING = {
  in: 560, // ms from the first dot to a solid fill
  out: 220, // ms to clear when the pointer leaves
  fill: 0.8, // share of `in` before the threads close into the fill; the grain holds for a beat before
};
// The grain's own numbers, scaled from a page down to a button.
const SPACING = 3.4; // average px between threads
const STEP = 2; // px between points along a thread
const JOIN = 26; // px a dot takes to curve onto its thread
const MOST = 1; // the threads' strongest ink, before the fill
// A button's label fills most of its height, so the threads bend around it
// gently and pass behind it, faint, as the grain does behind body text,
// instead of parting fully as they do around a page's title.
const BEND = 0.45;

// The same hash and easing curves as grain.js, so it moves the same way.
const random = (text) => {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5 | 0;
    const t = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
  };
};
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (t) => { const c = clamp(t); return c * c * (3 - 2 * c); };
// Quick to get going, long to come to rest.
const glide = (t) => { const c = clamp(t); return smooth(1 - (1 - c) ** 1.7); };
// How far a thread `d` from the middle of a gap of half-height `r` moves to clear it.
const push = (d, r) => (d < 0 ? -1 : 1) * (Math.sqrt(d * d + r * r) - Math.abs(d));

export function threadButton(btn, rate = () => 1) {
  const canvas = document.createElement('canvas');
  canvas.className = 'threads';
  canvas.setAttribute('aria-hidden', 'true');
  btn.prepend(canvas);
  const g = canvas.getContext('2d');
  let W = 0, H = 0, knot = null, zone = null, lines = [], dots = [], ink = '';
  let t = 0, dir = 0, last = 0, frame = 0;

  /** The button's size and where its label sits: the knot the grain bends around. */
  function measure() {
    const box = btn.getBoundingClientRect();
    W = box.width; H = box.height;
    if (!W || !H) return;
    const scale = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
    g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    const around = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity };
    const walk = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      if (!n.textContent.trim()) continue;
      range.selectNodeContents(n);
      const k = range.getBoundingClientRect();
      around.l = Math.min(around.l, k.left - box.left); around.r = Math.max(around.r, k.right - box.left);
      around.t = Math.min(around.t, k.top - box.top); around.b = Math.max(around.b, k.bottom - box.top);
    }
    if (around.l === Infinity) Object.assign(around, { l: W * 0.3, r: W * 0.7, t: H * 0.35, b: H * 0.65 });
    knot = { x: (around.l + around.r) / 2, y: (around.t + around.b) / 2, w: (around.r - around.l) / 2 * 0.86, h: ((around.b - around.t) / 2 + 1.5) * BEND, fall: Math.max(12, W * 0.2) };
    zone = { x0: around.l - 2, x1: around.r + 2, y0: around.t - 1, y1: around.b + 1 };
  }

  /** A new pattern, from a new seed: every hover grows different grain. */
  function grow(seed) {
    const rnd = random(seed);
    const waves = [0, 1, 2].map((i) => ({ a: [2.4, 1.3, 0.55][i] * (0.7 + rnd() * 0.6), f: [0.013, 0.031, 0.078][i] * (0.8 + rnd() * 0.4), p: rnd() * 6.28, d: 0.02 + rnd() * 0.03 }));
    const lead = (x, y) => waves.reduce((s, w) => s + w.a * Math.sin(x * w.f + w.p + y * w.d), 0);

    // Years of fast and slow growth: runs of tight threads, then wider ones.
    lines = [];
    const slow = rnd() * 6.28;
    for (let y = -3; y < H + 3;) {
      const year = 0.5 + 0.5 * Math.sin(lines.length * 0.55 + slow);
      const mid = lead(knot.x, y), d = y + mid - knot.y;
      // Threads squeezed against the label are lighter, or they'd merge into one edge.
      const room = 0.4 + 0.6 * Math.abs(d) / Math.hypot(d, knot.h);
      const line = { ink: 0.45 + 0.55 * (1 - year) * (0.6 + 0.4 * rnd()), wide: 0.7 + rnd() * 0.7, ys: [], show: [] };
      for (let x = -STEP * 2; x <= W + STEP * 2; x += STEP) {
        const dx = Math.abs(x - knot.x);
        const past = Math.max(0, dx - knot.w) / knot.fall;
        const near = Math.exp(-past * past);
        const swell = 1 + 0.3 * Math.max(0, 1 - (dx / (knot.w + knot.fall * 0.5)) ** 2);
        const yy = y + mid + (lead(x, y) - mid) * (1 - near) + push(d, knot.h * swell * near);
        line.ys.push(yy);
        // Fainter where the threads pass behind the words, eased so no box shows.
        const inX = Math.min(x - zone.x0, zone.x1 - x) / 10 + 1, inY = Math.min(yy - zone.y0, zone.y1 - yy) / 3 + 1;
        const quiet = 1 - 0.6 * clamp(inX) * clamp(inY);
        line.show.push(line.ink * (1 - (1 - room) * clamp(2 - dx / (knot.w + knot.fall))) * quiet);
      }
      lines.push(line);
      y += SPACING * (0.45 + year * 1.1) * (0.85 + rnd() * 0.3);
    }

    // Each thread is shared by a few dots, each drawing its own stretch, setting
    // off left to right with plenty of disorder. The rest only ride along and
    // end up as flecks.
    dots = [];
    const add = (line, from, to, draws) => {
      const turn = rnd() * 6.28, far = 6 + rnd() * 18;
      dots.push({
        line, from, to, draws, dx: Math.cos(turn) * far * 0.5, dy: Math.sin(turn) * far, sway: rnd() * 6.28,
        wait: 0.02 + 0.1 * clamp(from / W) + rnd() * 0.08, takes: 0.22 + rnd() * 0.14,
        size: draws ? 1.1 + rnd() * 0.8 : 0.7 + rnd() * 0.6, len: 1.5 + rnd() * 3.5, ink: 0.5 + rnd() * 0.5,
      });
    };
    for (const line of lines) {
      const share = Math.max(28, W / Math.max(2, Math.round(W / (40 + rnd() * 30))));
      for (let x = -STEP - rnd() * share * 0.8; x < W + STEP; x += share) add(line, x, x + share, true);
    }
    for (let n = Math.min(40, Math.round(W * H / 180)); n > 0; n--) {
      const x = rnd() * W;
      add(lines[Math.floor(rnd() * lines.length)], x - 14 - rnd() * 22, x, false);
    }
  }

  const at = (row, x) => {
    const i0 = Math.max(0, Math.min(row.length - 1.001, (x + STEP * 2) / STEP)), i = Math.floor(i0);
    return row[i] + (row[i + 1] - row[i]) * (i0 - i);
  };
  const edge = (y) => clamp((y + 2) / 4) * clamp((H + 2 - y) / 4);

  // One stroke along a thread. `more(x)` gives { up, ink } to lift it off its
  // thread or change its strength. Neighbours of the same strength share a stroke.
  function trace(line, x0, to, most, width, more) {
    let px = null, py = 0, run = null;
    g.lineWidth = width;
    for (let x = x0; ; x = Math.min(to, x + STEP)) {
      const m = more ? more(x) : null;
      const y = at(line.ys, x) + (m ? m.up : 0);
      const a = Math.round(Math.min(1, most * at(line.show, x) * (m ? m.ink : 1) * edge(y)) * 40) / 40;
      if (px !== null) {
        if (a !== run) {
          if (run) g.stroke();
          run = a;
          if (a) { g.globalAlpha = a; g.beginPath(); g.moveTo(px, py); }
        }
        if (a) g.lineTo(x, y);
      }
      px = x; py = y;
      if (x >= to) break;
    }
    if (run) g.stroke();
  }

  function draw() {
    g.clearRect(0, 0, W, H);
    if (t <= 0 || !W || !lines.length) return;
    const p = t / TIMING.in; // 0 to 1 along the opening
    const fill = smooth((p - TIMING.fill) / (1 - TIMING.fill));
    const ms = t * 7; // the grain's clock, sped up to a button's
    g.strokeStyle = ink; g.fillStyle = ink; g.lineCap = 'round'; g.lineJoin = 'round';

    // The fill comes in evenly under the threads as they thicken, so no gap
    // is left and no paler patch shows behind the label.
    if (fill > 0) { g.globalAlpha = smooth(fill); g.fillRect(0, 0, W, H); }
    if (fill > 0) {
      const most = MOST + (1 / 0.2 - MOST) * fill; // strong enough to show over the fill
      for (const line of lines) trace(line, -STEP, W + STEP, most, line.wide + (SPACING * 1.8 - line.wide) * fill);
    }

    for (const o of dots) {
      const gone = glide((p / TIMING.fill - o.wait) / o.takes);
      const loose = 1 - gone;
      const first = o.from - JOIN * 0.6;
      const x = first + (o.to - first) * gone;
      // Heavy while it sets off, down to its resting size about halfway along.
      const heavy = smooth((loose - 0.45) / 0.4);
      // A dot starts off its thread and curves onto it; the trail keeps the curve.
      const lift = (x2) => o.dy * (1 - smooth((x2 - first) / JOIN)) * loose;
      if (o.draws && gone > 0.004 && fill < 1) {
        trace(o.line, first, x, MOST * (1 - fill), o.line.wide, (x2) => ({
          up: lift(x2),
          // Wettest just behind the dot. The curve in fades, since another dot draws that stretch.
          ink: smooth((x2 - first) / (JOIN * 0.6)) * (1 + 1.5 * Math.exp((x2 - x) / 7) * heavy),
        }));
      }
      if (gone <= 0 && o.wait * TIMING.fill > p + 0.05) continue;
      const bob = Math.sin(ms / 620 + o.sway) * 2.2 * loose;
      const early = 1 - smooth(gone * 6);
      const dotX = x + (o.dx + bob) * early, dotY = at(o.line.ys, x) + lift(x) + bob * 0.7 * early;
      const slope = Math.atan2(at(o.line.ys, x + 2) - at(o.line.ys, x - 2), 4) * (1 - early);
      const len = o.len * (1 - early * 0.95);
      const a = MOST * o.ink * (1.1 + 1.1 * heavy) * clamp(p * 8 + 0.35) * edge(dotY) * (1 - fill);
      if (a < 0.02) continue;
      g.globalAlpha = Math.min(1, a);
      g.lineWidth = o.size * (1 + 0.7 * heavy);
      g.beginPath();
      g.moveTo(dotX - Math.cos(slope) * len / 2, dotY - Math.sin(slope) * len / 2);
      g.lineTo(dotX + Math.cos(slope) * len / 2 + 0.01, dotY + Math.sin(slope) * len / 2);
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  function tick(now) {
    frame = 0;
    const dt = Math.min(64, now - (last || now));
    last = now;
    const total = dir > 0 ? TIMING.in : TIMING.out;
    t = Math.max(0, Math.min(TIMING.in, t + dir * dt * (TIMING.in / total) * rate()));
    draw();
    // The label changes colour once the fill is three-quarters in, so it's
    // never dark on dark (or light on light) while the fill finishes.
    btn.classList.toggle('is-filled', smooth((t / TIMING.in - TIMING.fill) / (1 - TIMING.fill)) >= 0.75);
    if ((dir > 0 && t < TIMING.in) || (dir < 0 && t > 0)) frame = requestAnimationFrame(tick);
    else last = 0;
  }

  function go(to) {
    // Starting from nothing: measure again and grow a fresh pattern.
    if (to > 0 && t === 0) {
      measure();
      if (!W) return;
      grow(`${btn.textContent.trim()}:${Math.random()}`);
    }
    if (!W) return;
    ink = getComputedStyle(canvas).color;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      cancelAnimationFrame(frame); frame = 0;
      t = to > 0 ? TIMING.in : 0; draw();
      btn.classList.toggle('is-filled', to > 0);
      return;
    }
    dir = to;
    if (!frame) { last = 0; frame = requestAnimationFrame(tick); }
  }

  if (window.ResizeObserver) {
    new ResizeObserver(() => {
      if (!lines.length || t === 0) return;
      const was = `${W}x${H}`;
      measure();
      if (`${W}x${H}` !== was) { grow(`${btn.textContent.trim()}:${Math.random()}`); draw(); }
    }).observe(btn);
  }
  return { enter: () => go(1), leave: () => go(-1), measure };
}

/** Wire one button: hover and keyboard focus fill it; leaving both clears it. */
export function wire(btn, rate) {
  let threads = null, hovered = false, focused = false;
  const update = () => {
    if (!threads) threads = threadButton(btn, rate);
    if (hovered || focused) threads.enter(); else threads.leave();
  };
  btn.addEventListener('pointerenter', () => { hovered = true; update(); });
  btn.addEventListener('pointerleave', () => { hovered = false; if (threads) update(); });
  btn.addEventListener('focus', () => { focused = btn.matches(':focus-visible'); if (focused) update(); });
  btn.addEventListener('blur', () => { focused = false; if (threads) update(); });
  btn.classList.add('has-threads');
}

ready(() => {
  document.querySelectorAll(BUTTONS).forEach((btn) => wire(btn));
});
