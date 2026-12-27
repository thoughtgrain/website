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

/* --------------------------------------------------------------------- cz */

/** How much of a wave the quick part gets. 1 is a plain sine, and tiny is bright. */
const quickPart = (hz, bent) => Math.max(0.008, Math.min(1, hz / 9000)) ** bent;

/**
 * Where to read the sine, for a place in the wave. Both go from 0 to 1, but
 * RESO's reading runs on through several sines in one wave.
 */
export function readAt(shape, place, bent, hz) {
  const quick = quickPart(hz, bent);
  const knee = quick / 2;
  if (shape === 'square') {
    const half = (place * 2) % 1;
    return (Math.floor(place * 2) + Math.min(half / quick, 1)) / 2;
  }
  if (shape === 'pulse') return Math.min(place / quick, 1);
  if (shape.startsWith('reso')) return place * (1 + bent * Math.max(1, Math.min(24, 6000 / hz)));
  if (shape === 'double') return place < knee ? place / knee : 1 + (place - knee) / (1 - knee);
  if (shape === 'sawpls') return place < 0.5 ? place : 0.5 + Math.min((place * 2 - 1) / quick, 1) / 2;
  return place < knee ? (place * 0.5) / knee : 0.5 + ((place - knee) * 0.5) / (1 - knee);
}

/** The three RESOs fade out over each wave, each in its own way. */
const FADES = {
  reso: (place) => 1 - place,
  reso2: (place) => 1 - Math.abs(place * 2 - 1),
  reso3: (place) => Math.min(2 - place * 2, 1),
};

/** One sample of a bent sine. */
export function bentSine(shape, place, bent, hz) {
  const v = -Math.cos(2 * Math.PI * readAt(shape, place, bent, hz));
  return FADES[shape] ? (v + 1) * FADES[shape](place) - 1 : v;
}

/** How bent the wave is, `age` seconds into a note: the file's first five lines. */
export function bendAt(age, { bend = 0.9, settle = 0.7, bounce = false, beat = 0.6 } = {}) {
  const fades = 0.05 ** (age / settle);
  if (!bounce) return bend * fades;
  const beats = age / (beat / 2);
  return bend * (1 - (beats - Math.floor(beats))) ** 2 * fades ** 0.25;
}

/** The CZ post's file, playing one note. `still` keeps the bend where it is. */
export function cz({ hz = 131, shape = 'saw', seconds = 1, ring = 0, still = false, ...move } = {}) {
  const n = Math.round(seconds * RATE);
  const out = new Float32Array(n);
  const up = hz * 2 ** (31 / 12);
  for (let i = 0; i < n; i += 1) {
    const age = i / RATE;
    const one = bentSine(shape, (age * hz) % 1, still ? move.bend : bendAt(age, move), hz);
    out[i] = (one + (one * Math.sin(2 * Math.PI * ((age * up) % 1)) - one) * ring) * 0.5;
  }
  return out;
}

/**
 * The same wave the way a CZ's chip makes it, for comparing. The recipe is from
 * MAME's description of the uPD933: 2,048 places in a wave, 4,096 levels, and
 * and nothing in between. The knee isn't rounded, so both have the same bend.
 * This is written from that description, not copied from it.
 */
export function chipSine(shape, place, bent, hz) {
  const at = Math.floor(place * 2048);
  const knee = quickPart(hz, bent) * 1024;
  const times = 1 + bent * Math.max(1, Math.min(24, 6000 / hz));
  let to;
  if (shape === 'square') to = Math.min(((at % 1024) * 1024) / knee, 1023) + (at >= 1024 ? 1024 : 0);
  else if (shape === 'pulse') to = Math.min((at * 1024) / knee, 2047);
  else if (shape === 'double') to = at < knee ? (at * 2048) / knee : ((at - knee) * 2048) / (2048 - knee);
  else if (shape === 'sawpls') to = at < 1024 ? at : Math.min(1024 + ((at - 1024) * 1024) / knee, 2047);
  else if (shape.startsWith('reso')) to = (at * times) % 2048;
  else to = at < knee ? (at * 1024) / knee : 1024 + ((at - knee) * 1024) / (2048 - knee);
  const level = Math.floor((4095 * (1 - Math.cos((2 * Math.PI * Math.floor(to)) / 2047))) / 2);
  const fade = FADES[shape] ? FADES[shape](at / 2048) : 1;
  return (level * fade) / 2047.5 - 1;
}

/** A steady note made by either one: `make` is bentSine or chipSine. */
export function steady(make, shape, bent, hz, seconds = 0.1) {
  const out = new Float32Array(Math.round(seconds * RATE));
  for (let i = 0; i < out.length; i += 1) out[i] = make(shape, ((i / RATE) * hz) % 1, bent, hz) * 0.5;
  return out;
}

/** Two bars of a bass line at 100 beats a minute: [step, how many steps, note]. */
export const CZ_LINE = [[0, 6, 33], [6, 2, 45], [8, 5, 33], [14, 2, 43], [16, 6, 36], [22, 2, 48], [24, 4, 31], [28, 4, 43]];
export const CZ_STEPS = 32;
export const CZ_STEP = 0.15;

export function czLine(options) {
  const out = new Float32Array(Math.round(CZ_STEPS * CZ_STEP * RATE));
  CZ_LINE.forEach(([at, long, key]) => {
    const note = cz({ ...options, hz: 440 * 2 ** ((key - 69) / 12), seconds: long * CZ_STEP });
    const from = Math.round(at * CZ_STEP * RATE);
    const edge = 0.006 * RATE;
    for (let i = 0; i < note.length && from + i < out.length; i += 1) {
      out[from + i] = note[i] * Math.min(1, i / edge, (note.length - i) / edge);
    }
  });
  return out;
}

/** The first few harmonics of a steady wave, in dB below the loudest. More waves measures them more exactly. */
export function harmonics(samples, hz, count = 8, waves = 8) {
  const n = Math.min(samples.length, Math.round((RATE / hz) * waves));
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
