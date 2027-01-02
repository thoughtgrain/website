/**
 * grain.js: wood grain that dots draw behind a page's title.
 *
 * Loose dots find their way onto a line and draw it as they go, until together
 * they've drawn grain that bends around the title, the way real grain bends
 * around a knot. After that, every line is a string to pluck.
 *
 *   const g = grain(canvas, { knot, quiet, height, seed, spacing, pluck });
 *
 * - knot: elements the grain bends around
 * - quiet: elements the lines cross; the grain is fainter there
 * - height: a function giving the canvas's height in pixels
 * - seed: any text; the same text always gives the same pattern
 * - spacing: average gap between lines, in pixels
 * - pluck: whether the lines can answer the pointer
 *
 * grain-page.js decides which pages get it and whether it moves. Nothing here
 * runs once the grain is still: no timers, and no animation frames.
 */

const END = 3900; // ms for the opening, inside WCAG 2.2.2's five seconds
// Pixels between points along a line. Finished lines use the finer step whether they're moving or at
// rest, so nothing shifts as they settle. The opening draws more, so it uses the coarser one.
const STEP = 7, ROUGH = 14;
const CELL = 7, EDGE = 30; // spacing of the kept values, and how many sit off the left side
const JOIN = 170; // pixels a dot takes to curve onto its line

// The strings. Simulated at a fixed rate, so they ring the same on any screen.
const RATE = 120, STIFF = 1100, RING = 6.5, HOLD = 16, STOP = 60; // steps a second, spring, damping free, held and paused
const REACH = 38, SPREAD = 105, SPEED = 1900; // px pulled, px wide, px/s a ripple travels along the line
const PAST = 128; // steps of history each line keeps, so ripples can arrive late further away

// The four exported here are also used by the figures in the post that explains this file
// (components/lines.jsx), so the figures can't drift from the home page.
export const random = (text) => {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5 | 0;
    const t = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
  };
};
const clamp = (v) => Math.max(0, Math.min(1, v));
export const smooth = (t) => { const c = clamp(t); return c * c * (3 - 2 * c); };
// Quick to get going, long to come to rest.
export const glide = (t) => { const c = clamp(t); return smooth(1 - (1 - c) ** 1.7); };
// How far a line `d` from the middle of a gap of half-height `r` has to move to clear it.
// sqrt(d² + r²) keeps the lines in order, so no two ever cross.
export const push = (d, r) => (d < 0 ? -1 : 1) * (Math.sqrt(d * d + r * r) - Math.abs(d));

export function grain(canvas, opts) {
  const g = canvas.getContext('2d');
  let W, H, lines, dots, knot, zones, lead, start = 0, frame = 0, done = false, still = false, measured = '';
  let step = 0, clock = 0, ringing = false, drawn = 0, finest = 3;
  const hand = { x: 0, y: 0, on: false };

  // The grain at rest. A line picks its side of the knot once, at the middle, so it can't switch.
  const plotY = (line, x) => {
    const dx = Math.abs(x - knot.x);
    const past = Math.max(0, dx - knot.w) / knot.fall;
    const near = Math.exp(-past * past);
    const swell = 1 + 0.3 * Math.max(0, 1 - (dx / (knot.w + knot.fall * 0.5)) ** 2);
    return line.y + line.mid + (lead(x, line.y) - line.mid) * (1 - near) + push(line.d, knot.h * swell * near);
  };
  // That's a lot of sums per point, and the answer only changes when the page does, so keep it.
  const from = (row, x) => {
    const at = Math.max(0, Math.min(row.length - 1.001, x / CELL + EDGE)), i = Math.floor(at);
    return row[i] + (row[i + 1] - row[i]) * (at - i);
  };
  const calmY = (line, x) => from(line.calm, x);
  const yAt = (line, x) => {
    const y = calmY(line, x);
    if (!line.awake) return y;
    const far = Math.abs(x - line.at);
    // Rounded off at the finger, so the pull is a curve and not a corner.
    const late = Math.min(PAST - 2, (Math.hypot(far, 70) - 70) / SPEED * RATE);
    const i = Math.floor(late), f = late - i;
    const then = (n) => line.was[(step - n + PAST * 2) % PAST];
    return y + (then(i) * (1 - f) + then(i + 1) * f) / (1 + (far / SPREAD) ** 2);
  };

  function measure() {
    canvas.style.height = `${Math.round(opts.height())}px`;
    const box = canvas.getBoundingClientRect();
    // One canvas pixel per screen pixel. Any other ratio leaves the browser to resample hairlines, and
    // iPhones can do that differently before and after a tap, which shows as lines changing weight.
    const scale = Math.min(finest, window.devicePixelRatio || 1);
    W = box.width; H = box.height;
    if (!W) return; // not shown: forced colours, more contrast or print
    canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
    g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);

    const around = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity };
    for (const el of opts.knot) {
      const words = document.createRange();
      words.selectNodeContents(el);
      const k = words.getBoundingClientRect();
      around.l = Math.min(around.l, k.left - box.left); around.r = Math.max(around.r, k.right - box.left);
      around.t = Math.min(around.t, k.top - box.top); around.b = Math.max(around.b, k.bottom - box.top);
    }
    knot = { x: (around.l + around.r) / 2, y: (around.t + around.b) / 2, w: (around.r - around.l) / 2 * 0.86, h: (around.b - around.t) / 2 + 12, fall: Math.min(230, W * 0.2) };
    zones = [...opts.knot, ...opts.quiet].map((el) => {
      const r = el.getBoundingClientRect();
      return { x0: r.left - box.left, x1: r.right - box.left, y0: r.top - box.top - 6, y1: r.bottom - box.top + 6 };
    }).filter((z) => z.y0 < H && z.x1 > z.x0);

    const rnd = random(opts.seed);
    const waves = [0, 1, 2].map((i) => ({ a: [15, 8, 3.5][i] * (0.7 + rnd() * 0.6), f: [0.0021, 0.0052, 0.013][i] * (0.8 + rnd() * 0.4), p: rnd() * 6.28, d: 0.0025 + rnd() * 0.004 }));
    lead = (x, y) => waves.reduce((s, w) => s + w.a * Math.sin(x * w.f + w.p + y * w.d), 0);

    // Years of fast and slow growth: runs of tight lines, then wider ones.
    lines = [];
    const slow = rnd() * 6.28;
    for (let y = -30; y < H + 30;) {
      const year = 0.5 + 0.5 * Math.sin(lines.length * 0.55 + slow);
      const mid = lead(knot.x, y), d = y + mid - knot.y;
      // Lines squeezed against the knot are drawn lighter, or they'd merge into one hard edge.
      const room = 0.4 + 0.6 * Math.abs(d) / Math.hypot(d, knot.h);
      lines.push({ y, mid, d, room, ink: 0.45 + 0.55 * (1 - year) * (0.6 + 0.4 * rnd()), wide: 0.7 + rnd() * 0.7, at: 0, s: 0, v: 0, was: new Float32Array(PAST), awake: false });
      y += opts.spacing * (0.45 + year * 1.1) * (0.85 + rnd() * 0.3);
    }

    const cells = Math.ceil(W / CELL) + EDGE + 6;
    for (const line of lines) {
      line.calm = Float32Array.from({ length: cells }, (_, i) => plotY(line, (i - EDGE) * CELL));
      line.show = Float32Array.from({ length: cells }, (_, i) => {
        const x = (i - EDGE) * CELL, y = line.calm[i];
        return restInk(line, x) * edge(y) * quietAt(x, y);
      });
    }

    // Each line is shared between a few dots. One starts where the next one's stretch begins, so
    // between them they draw all of it. The rest only ride along, and end up as flecks in the grain.
    dots = [];
    const add = (line, from, to, draws) => {
      const turn = rnd() * 6.28, far = 30 + rnd() * 110;
      dots.push({
        line, from, to, draws, dx: Math.cos(turn) * far * 0.5, dy: Math.sin(turn) * far, sway: rnd() * 6.28,
        wait: 250 + 750 * clamp(from / W) + rnd() * 450, takes: 1500 + rnd() * 850,
        size: draws ? 1.3 + rnd() * 0.9 : 0.8 + rnd() * 0.8, len: 3 + rnd() * 8, ink: 0.5 + rnd() * 0.5,
      });
    };
    for (const line of lines) {
      const share = Math.max(150, W / Math.max(2, Math.round(W / (230 + rnd() * 120))));
      for (let x = -STEP - rnd() * share * 0.8; x < W + STEP; x += share) add(line, x, x + share, true);
    }
    for (let n = Math.min(620, Math.round(W * H / 1500)); n > 0; n--) {
      const x = rnd() * W;
      add(lines[Math.floor(rnd() * lines.length)], x - 90 - rnd() * 140, x, false);
    }
  }

  // Fainter where the lines pass behind words, eased at the edges so no box shows.
  const quietAt = (x, y) => {
    let q = 1;
    for (const z of zones) {
      const inX = Math.min(x - z.x0, z.x1 - x) / 40 + 1, inY = Math.min(y - z.y0, z.y1 - y) / 16 + 1;
      q = Math.min(q, 1 - 0.78 * clamp(inX) * clamp(inY));
    }
    return q;
  };
  const edge = (y) => clamp(y / 50) * clamp((H - y) / 130);
  const restInk = (line, x) => {
    const dx = Math.abs(x - knot.x) / (knot.w + knot.fall);
    return line.ink * (1 - (1 - line.room) * clamp(2 - dx));
  };

  // One stroke along a line. `more(x)` gives { up, ink } to lift it off its line or change its strength.
  function trace(line, x0, to, most, more) {
    let px = null, py = 0, run = null;
    g.lineWidth = line.wide;
    const stride = done ? STEP : ROUGH;
    for (let x = x0; ; x = Math.min(to, x + stride)) {
      const m = more ? more(x) : null;
      const y = yAt(line, x) + (m ? m.up : 0);
      // Rounded, so neighbours of the same strength share one stroke.
      const a = Math.round(Math.min(1, most * from(line.show, x) * (m ? m.ink : 1)) * 40) / 40;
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

  function draw(t) {
    if (!W) return;
    const css = getComputedStyle(canvas);
    const most = Number(css.getPropertyValue('--grain-ink')) || 0.4;
    g.clearRect(0, 0, W, H);
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = css.color;

    if (t >= END) for (const line of lines) trace(line, -STEP, W + STEP, most);

    for (const o of dots) {
      const gone = t >= END ? 1 : glide((t - o.wait) / o.takes);
      const loose = 1 - gone;
      const first = o.from - JOIN * 0.6;
      const x = first + (o.to - first) * gone;
      // Heavy while it sets off, down to its resting size about halfway along.
      const heavy = smooth((loose - 0.45) / 0.4);
      // A dot starts off its line and curves onto it. Its trail keeps that curve, then relaxes with it.
      const lift = (at) => o.dy * (1 - smooth((at - first) / JOIN)) * loose;

      if (o.draws && t < END && gone > 0.004) {
        trace(o.line, first, x, most, (at) => ({
          up: lift(at),
          // Wettest just behind the dot. The curve in fades out, since another dot draws that stretch.
          ink: smooth((at - first) / (JOIN * 0.6)) * (1 + 1.5 * Math.exp((at - x) / 45) * heavy),
        }));
      }

      const bob = Math.sin(t / 620 + o.sway) * 6 * loose;
      const early = 1 - smooth(gone * 6);
      const dotX = x + (o.dx + bob) * early, dotY = yAt(o.line, x) + lift(x) + bob * 0.7 * early;
      const slope = Math.atan2(yAt(o.line, x + 5) - yAt(o.line, x - 5), 10) * (1 - early);
      const len = o.len * (1 - early * 0.95);
      const a = most * o.ink * (1.1 + 1.1 * heavy) * clamp(t / 300 + 0.35) * edge(dotY) * quietAt(dotX, dotY);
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

  // Each line is a spring at the point it was touched. The hand pulls it aside; crossing it, or
  // letting go, moves where it wants to be, and it overshoots and rings its way there.
  function swing() {
    ringing = false;
    step = (step + 1) % PAST;
    for (const line of lines) {
      let want = 0;
      if (hand.on) {
        if (Math.abs(line.s) < 1) line.at = hand.x; else line.at += (hand.x - line.at) * 0.08;
        want = push(calmY(line, hand.x) - hand.y, REACH);
        if (Math.abs(want) < 0.4) want = 0;
      }
      line.v += ((want - line.s) * STIFF - line.v * (hand.on ? HOLD : still ? STOP : RING)) / RATE;
      line.s += line.v / RATE;
      const moving = Math.abs(line.v) > 1.5 || Math.abs(want - line.s) > 0.08;
      if (!moving) { line.s = want; line.v = 0; }
      line.was[step] = line.s;
      // Quiet only once the last ripple has run off the end of its history.
      line.rest = moving || want ? 0 : (line.rest || 0) + 1;
      line.awake = line.rest < PAST;
      if (moving || (line.awake && !want)) ringing = true;
    }
  }

  function tick(now) {
    frame = 0;
    if (!W) return;
    // The clock starts with the first frame, so a page opened in a background tab still plays.
    start ||= now;
    const t = now - start;
    if (!done) {
      if (t >= END) done = true;
      // A phone that can't keep up gets fewer pixels, decided early, before the lines are drawn.
      drawn++;
      if (finest > 2 && t > 700 && t < 1000 && drawn / t < 0.05) { finest = 2; measure(); }
      draw(Math.min(t, END));
      if (!done) next();
      return;
    }
    if (!clock) clock = now - 1000 / RATE;
    for (let n = 0; clock + 1000 / RATE <= now && n < 12; n++) { swing(); clock += 1000 / RATE; }
    if (now - clock > 100) clock = now;
    draw(END);
    if (ringing) next(); else clock = 0;
  }
  const next = () => { if (!frame) frame = requestAnimationFrame(tick); };

  if (opts.pluck) {
    const move = (e) => {
      if (!done || still) return;
      const box = canvas.getBoundingClientRect();
      hand.x = e.clientX - box.left; hand.y = e.clientY - box.top;
      const was = hand.on;
      hand.on = hand.y > -40 && hand.y < H;
      if (hand.on || was) next();
    };
    const letGo = () => { if (hand.on) { hand.on = false; next(); } };
    addEventListener('pointermove', move, { passive: true });
    addEventListener('pointerdown', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', letGo);
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (e.pointerType !== 'mouse') letGo(); });
  }

  // Follows the page: a new width, or a title that wrapped differently once its font arrived.
  const shape = () => [canvas, ...opts.knot].map((el) => `${el.clientWidth || el.offsetWidth}x${el.offsetHeight}`).join();
  const watch = new ResizeObserver(() => {
    if (!canvas.clientWidth || shape() === measured) return;
    measure();
    measured = shape();
    if (done) draw(END); else next();
  });
  const begin = (over) => {
    hand.on = false; clock = 0; drawn = 0; start = 0; done = over;
    measure();
    measured = shape();
    for (const el of [canvas, ...opts.knot]) watch.observe(el);
  };

  return {
    /** The opening: dots draw the lines, and then the lines can be plucked. */
    play() { begin(false); next(); },
    /** Straight to the finished pattern. `asleep` leaves the lines still when they're touched. */
    settle(asleep) { cancelAnimationFrame(frame); frame = 0; still = asleep; begin(true); draw(END); },
    /** Lines that are moving come to rest without ringing, and an opening jumps to its end. */
    pause() { still = true; hand.on = false; done = true; next(); },
    /** The lines answer the pointer again. */
    resume() { still = false; },
    /** Again in the current colours. */
    redraw() { if (done) draw(END); },
  };
}
