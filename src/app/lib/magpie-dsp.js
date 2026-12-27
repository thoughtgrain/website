/**
 * magpie-dsp.js: the sums from the MAGPIE posts, so the figures can do them.
 *
 * These are the same lines as the .drm and .syn files the posts show, worked
 * out the way MAGPIE works them out: one sample at a time, 44,100 a second.
 * I compared them with MAGPIE's own output and they're the same wave, so what
 * you see and hear in a figure is what the file makes. If a file in a post
 * changes, change it here too. No React and no DOM, so the server can draw the
 * first picture.
 */

export const RATE = 44100;

/** A soft ceiling: quiet sounds go through untouched, loud ones round off. */
export function soft(x) {
  const c = Math.max(-3, Math.min(3, x));
  return (c * (27 + c * c)) / (27 + 9 * c * c);
}

/** The same hiss every time, so the server and the browser draw the same picture. */
export function hiss(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2147483648 - 1;
  };
}

/* ------------------------------------------------------------------- drum */

/** What each step of the drum post adds. */
export const DRUM_STEPS = ['wobble', 'fade', 'drop', 'click'];

/**
 * THUMP, up to a step.
 *
 *   step   0 a steady wobble, 1 it fades, 2 its pitch falls, 3 the click
 *   decay  how long until it's silent, in seconds
 *   tone   how far the pitch falls, 0-100
 *   snap   how loud the click is, 0-100
 */
export function drum({ step = 3, decay = 0.4, tone = 50, snap = 30, seconds = 0.5 } = {}) {
  const n = Math.round(seconds * RATE);
  const out = new Float32Array(n);
  const noise = hiss();
  let turn = 0;
  for (let i = 0; i < n; i += 1) {
    const age = i / RATE;
    const drop = 0.5 ** (age / 0.012);
    const pitch = step >= 2 ? 50 + tone * 3 * drop : 50;
    const body = Math.sin(turn * 2 * Math.PI) * (step >= 1 ? 0.001 ** (age / decay) : 1);
    turn = (turn + pitch / RATE) % 1;
    if (step >= 3) {
      const click = noise() * 0.001 ** (age / 0.004) * (snap / 100);
      out[i] = soft(body * 1.6 + click);
    } else out[i] = body;
  }
  return out;
}

/* ------------------------------------------------------------------ piano */

/** How strongly a pickup hears a tine at `at`, and in which direction it's changing. */
export const pickup = (at) => (2 * at) / (1 + at * at) ** 2;

/** How far a tine swings: low ones are long and swing much further. */
const most = (hz) => Math.min(4, 1.7 * (200 / hz) ** 0.78);

/**
 * TINES without its bell, thump and tremolo: the part the post builds.
 *
 *   hit    how hard the key was struck, 0-1
 *   voice  where the pickup sits, 0-100
 *   pick   false: the tine on its own, before any pickup
 */
export function tine({ hz = 131, hit = 0.6, voice = 50, bark = 50, seconds = 1.5, pick = true } = {}) {
  const n = Math.round(seconds * RATE);
  const out = new Float32Array(n);
  const far = most(hz);
  const swing = far * (0.05 + 0.95 * hit) * (0.35 + bark * 0.013);
  const long = (15.5 * (200 / hz) ** 0.76) / (1 + (hz / 1900) ** 2);
  const quick = 0.05 + 0.3 * hit;
  const off = 0.12 + voice * 0.0072;
  for (let i = 0; i < n; i += 1) {
    const age = i / RATE;
    const fade = 0.001 ** (age / long);
    const going = swing * (quick * fade ** 5 + (1 - quick) * fade);
    const turn = ((age * hz) % 1) * 6.283185;
    if (!pick) { out[i] = (going / far) * Math.sin(turn) * 0.6; continue; }
    const at = going * Math.sin(turn) + off;
    out[i] = soft((pickup(at) * going * Math.sin(turn + 1.570796) * 1.15) / far ** 0.62);
  }
  return out;
}

/** How far the tine swings for a hit, and where the pickup sits: what the picture needs. */
export const tineAt = ({ hz = 131, hit, voice, bark = 50 }) => ({
  swing: most(hz) * (0.05 + 0.95 * hit) * (0.35 + bark * 0.013),
  off: 0.12 + voice * 0.0072,
});

/** The first few harmonics of a steady wave, in dB below the loudest. */
export function harmonics(samples, hz, count = 8) {
  const n = Math.round(RATE / hz) * 8;
  const levels = [];
  for (let k = 1; k <= count; k += 1) {
    let a = 0;
    let b = 0;
    const w = (2 * Math.PI * hz * k) / RATE;
    for (let i = 0; i < n; i += 1) {
      const win = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n);
      a += samples[i] * win * Math.cos(w * i);
      b += samples[i] * win * Math.sin(w * i);
    }
    levels.push(Math.hypot(a, b));
  }
  const top = Math.max(...levels, 1e-9);
  return levels.map((x) => Math.max(-60, 20 * Math.log10(x / top + 1e-9)));
}

/* ----------------------------------------------------------------- shapes */

/** An SVG path through samples: the highest and lowest in each column. */
export function outline(samples, width, height, columns = 240) {
  const per = samples.length / columns;
  const mid = height / 2;
  const top = [];
  const low = [];
  for (let c = 0; c < columns; c += 1) {
    let hi = -1;
    let lo = 1;
    for (let i = Math.floor(c * per); i < Math.min(samples.length, Math.floor((c + 1) * per) + 1); i += 1) {
      hi = Math.max(hi, samples[i]);
      lo = Math.min(lo, samples[i]);
    }
    const x = ((c / (columns - 1)) * width).toFixed(1);
    top.push(`${x},${(mid - hi * mid * 0.94).toFixed(1)}`);
    low.unshift(`${x},${(mid - lo * mid * 0.94).toFixed(1)}`);
  }
  return `M${top.join('L')}L${low.join('L')}Z`;
}
