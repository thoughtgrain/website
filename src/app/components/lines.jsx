/**
 * lines.jsx: the five figures in "How the home page lines work".
 *
 * Each figure shows one step of drawing the home page's lines, in the order the
 * post explains them. The formulas that matter are imported from grain.js, which
 * draws the real thing, so a change there changes the figures too.
 *
 * They follow the rules at the top of demos.jsx: every figure is a complete
 * picture without JavaScript, starts the same on the server and in the browser,
 * and uses native controls. They're SVG and not canvas for the same reason: the
 * server can write SVG into the page.
 *
 * Hydrated as the `lines` island group (islands/client.jsx).
 */

import { useEffect, useId, useRef, useState } from 'react';

import { glide, push, random, smooth } from '../../js/grain.js';

const W = 640, H = 220;
const n = (v) => Math.round(v * 10) / 10;

/** The points of a line, as an SVG path. */
function pathOf(yAt, from = 0, to = W, step = 8) {
  let d = '';
  for (let x = from; x < to; x += step) d += `${d ? 'L' : 'M'}${n(x)} ${n(yAt(x))}`;
  return `${d}${d ? 'L' : 'M'}${n(to)} ${n(yAt(to))}`;
}

// Three waves of different sizes: long and tall, medium, short and small.
const WAVES = [
  { a: 26, f: 0.011, p: 0.6 },
  { a: 11, f: 0.027, p: 2.1 },
  { a: 4.5, f: 0.068, p: 4.2 },
];
const waveY = (x, count, row = 0) => WAVES.slice(0, count)
  .reduce((sum, w) => sum + w.a * Math.sin(x * w.f + w.p + row * 0.006), 0);

function Figure({ title, label, note, controls, children }) {
  return (
    <figure className="demo lines-demo">
      <figcaption className="demo__caption">
        <span className="kicker">Figure</span>
        <span className="demo__title">{title}</span>
      </figcaption>
      {controls}
      <svg className="lines-demo__picture" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>{children}</svg>
      <p className="demo__note t-small" aria-live="polite">{note}</p>
    </figure>
  );
}

function Choice({ legend, options, value, onChange }) {
  const name = useId();
  return (
    <fieldset className="demo__choice">
      <legend className="demo__legend">{legend}</legend>
      <div className="demo__options">
        {options.map((opt) => (
          <label className="demo__option" key={opt.value}>
            <input type="radio" name={name} value={opt.value} checked={value === opt.value} onChange={() => onChange(opt.value)} />
            <span>{opt.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Slider({ label, value, onChange, min = 0, max = 100, step = 1, text }) {
  const id = useId();
  return (
    <div className="lines-demo__slider">
      <label className="demo__legend" htmlFor={id}>{label}</label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={text} onChange={(e) => onChange(Number(e.target.value))} />
      <output className="demo__legend" htmlFor={id}>{text}</output>
    </div>
  );
}

/* ------------------------------------------------------------- 1. one line */

export function OneLine() {
  const [count, setCount] = useState('3');
  const c = Number(count);
  return (
    <Figure
      title="One line"
      label={`A curved line made from ${c} ${c === 1 ? 'wave' : 'waves'}`}
      note={['One long wave. The line is smooth and regular.', 'A long wave and a medium wave. The curves are no longer all the same.', 'Three waves added together. The line looks hand drawn.'][c - 1]}
      controls={<Choice legend="Number of waves" value={count} onChange={setCount} options={['1', '2', '3'].map((v) => ({ value: v, label: v }))} />}
    >
      {c > 1 && WAVES.slice(0, c).map((w, i) => (
        <path key={w.f} className="lines-demo__faint" d={pathOf((x) => H / 2 + w.a * Math.sin(x * w.f + w.p))} data-wave={i} />
      ))}
      <path className="lines-demo__strong" d={pathOf((x) => H / 2 + waveY(x, c))} />
    </Figure>
  );
}

/* ----------------------------------------------------------- 2. many lines */

/** Line positions down the picture. Uneven gaps rise and fall, then vary a little at random. */
function rows(uneven) {
  const rnd = random('growth');
  const out = [];
  for (let y = -44, i = 0; y < H + 44; i += 1) {
    const year = 0.5 + 0.5 * Math.sin(i * 0.55);
    out.push({ y, ink: uneven ? 0.35 + 0.55 * (1 - year) : 0.6 });
    y += uneven ? 13 * (0.45 + year * 1.1) * (0.85 + rnd() * 0.3) : 13;
  }
  return out;
}

export function ManyLines() {
  const [gaps, setGaps] = useState('uneven');
  return (
    <Figure
      title="Many lines"
      label={gaps === 'even' ? 'Curved lines with equal gaps' : 'Curved lines, some close together and some further apart'}
      note={gaps === 'even' ? 'Equal gaps look like printed stripes.' : 'Some gaps are narrow and some are wide, like the growth rings in wood.'}
      controls={<Choice legend="Gaps between lines" value={gaps} onChange={setGaps} options={[{ value: 'even', label: 'Equal' }, { value: 'uneven', label: 'Uneven' }]} />}
    >
      {rows(gaps === 'uneven').map((r) => (
        <path key={r.y} className="lines-demo__line" opacity={n(r.ink * 10) / 10} d={pathOf((x) => r.y + waveY(x, 3, r.y))} />
      ))}
    </Figure>
  );
}

/* -------------------------------------------------- 3. bend around a title */

const TITLE = { x: W / 2, y: H / 2, w: 118, fall: 120 };

/** One line of the finished pattern, moved out of the title's way by up to `gap`. */
function bentY(row, x, gap) {
  const middle = row.y + waveY(TITLE.x, 3, row.y);
  const past = Math.max(0, Math.abs(x - TITLE.x) - TITLE.w) / TITLE.fall;
  const near = Math.exp(-past * past);
  return row.y + waveY(x, 3, row.y) * (1 - near) + waveY(TITLE.x, 3, row.y) * near + push(middle - TITLE.y, gap * near || 0.001);
}

export function BendAroundTitle() {
  const [gap, setGap] = useState(36);
  return (
    <Figure
      title="Space for the title"
      label={gap ? 'Curved lines that bend above and below the word Title' : 'Curved lines that run straight through the word Title'}
      note={gap < 12 ? 'The lines cross the word, so it’s hard to read.' : 'Lines near the word move the most. Lines further away move less, and no two lines cross.'}
      controls={<Slider label="Size of the space" value={gap} onChange={setGap} max={60} text={`${gap} pixels`} />}
    >
      {rows(true).map((r) => (
        <path key={r.y} className="lines-demo__line" opacity={n(r.ink * 10) / 10} d={pathOf((x) => bentY(r, x, gap))} />
      ))}
      <text className="lines-demo__title" x={TITLE.x} y={TITLE.y + 15} textAnchor="middle">Title</text>
    </Figure>
  );
}

/* ----------------------------------------------- 4. dots that draw the lines */

const LENGTH = 3900; // the home page's opening, in milliseconds

/** Each dot has a stretch of line to draw, a place to start from, and its own timing. */
const DOTS = (() => {
  const rnd = random('dots');
  return rows(true).filter((r) => r.y > -20 && r.y < H + 20).flatMap((row) => {
    const share = W / 3;
    const first = -rnd() * share * 0.6;
    return [0, 1, 2, 3].map((i) => {
      const from = first + i * share;
      return { row, from, to: from + share, dy: (rnd() - 0.5) * 150, dx: (rnd() - 0.5) * 60, wait: 250 + 750 * Math.max(0, Math.min(1, from / W)) + rnd() * 450, takes: 1500 + rnd() * 850 };
    });
  });
})();

export function DotsDraw() {
  const [time, setTime] = useState(1500);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return undefined;
    let frame = 0, start = 0;
    const tick = (now) => {
      start ||= now;
      const t = Math.min(LENGTH, now - start);
      setTime(t);
      if (t < LENGTH) frame = requestAnimationFrame(tick); else setPlaying(false);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const seconds = (time / 1000).toFixed(1);
  return (
    <Figure
      title="Dots that draw the lines"
      label={`The animation ${seconds} seconds after it starts`}
      // The live region stays quiet while the animation runs.
      note={playing ? 'Playing.' : time < 300 ? 'The dots start in random places.' : time < 3000 ? 'Each dot moves onto its line, then draws one part of it.' : 'The dots have drawn every line. They stay in the picture as short dashes.'}
      controls={(
        <div className="lines-demo__controls">
          <Slider label="Time" value={Math.round(time)} onChange={(v) => { setPlaying(false); setTime(v); }} max={LENGTH} step={50} text={`${seconds} seconds`} />
          <button type="button" className="btn btn--secondary btn--sm" onClick={() => setPlaying((p) => !p)}>{playing ? 'Stop' : 'Play'}</button>
        </div>
      )}
    >
      {DOTS.map((d) => {
        const gone = glide((time - d.wait) / d.takes);
        const x = d.from + (d.to - d.from) * gone;
        const lift = (at) => d.dy * (1 - smooth((at - d.from) / 110)) * (1 - gone);
        const yAt = (at) => bentY(d.row, at, 36) + lift(at);
        const early = 1 - smooth(gone * 6);
        return (
          <g key={`${d.row.y}/${d.from}`}>
            {gone > 0.01 && <path className="lines-demo__line" opacity={n(d.row.ink * 10) / 10} d={pathOf(yAt, d.from, x)} />}
            <circle className="lines-demo__dot" cx={n(x + d.dx * early)} cy={n(yAt(x))} r={n(1.3 + 1.5 * (1 - gone))} />
          </g>
        );
      })}
    </Figure>
  );
}

/* ------------------------------------------------------- 5. a line you pull */

const FRICTION = { little: { value: 6.5, label: 'A little' }, lot: { value: 34, label: 'A lot' } };

/** Where a pulled line is, every 1/120 of a second after you let go. Same sums as the home page. */
function ring(friction) {
  const out = [];
  for (let s = -62, v = 0, i = 0; i < 180; i += 1) {
    out.push(s);
    v += (-s * 1100 - v * friction) / 120;
    s += v / 120;
  }
  return out;
}

export function PullLine() {
  const [friction, setFriction] = useState('little');
  const [at, setAt] = useState(0);
  const [moving, setMoving] = useState(false);
  const calm = useRef(false);
  const path = ring(FRICTION[friction].value);

  useEffect(() => { calm.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches; }, []);
  useEffect(() => {
    if (!moving) return undefined;
    let frame = 0, start = 0;
    const tick = (now) => {
      start ||= now;
      const i = Math.floor((now - start) / 1000 * 120);
      if (i < path.length) { setAt(i); frame = requestAnimationFrame(tick); } else { setAt(path.length - 1); setMoving(false); }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [moving, friction]); // eslint-disable-line react-hooks/exhaustive-deps

  const pulled = path[at];
  const lineY = (x) => 84 + pulled / (1 + ((x - W / 2) / 90) ** 2);
  return (
    <Figure
      title="A line you can pull"
      label="A straight line pulled up in the middle, above a chart of how it moves after you let go"
      note={friction === 'little' ? 'With a little friction, the line moves up and down several times before it stops.' : 'With a lot of friction, the line goes back and stops almost straight away.'}
      controls={(
        <div className="lines-demo__controls">
          <Choice legend="Friction" value={friction} onChange={(v) => { setFriction(v); setAt(0); setMoving(false); }} options={Object.entries(FRICTION).map(([value, f]) => ({ value, label: f.label }))} />
          <button type="button" className="btn btn--secondary btn--sm" onClick={() => { if (calm.current) setAt(at ? 0 : path.length - 1); else { setAt(0); setMoving(true); } }}>Let go of the line</button>
        </div>
      )}
    >
      <path className="lines-demo__strong" d={pathOf(lineY)} />
      <line className="lines-demo__axis" x1="0" x2={W} y1="178" y2="178" />
      <path className="lines-demo__faint" d={path.map((s, i) => `${i ? 'L' : 'M'}${n(i / (path.length - 1) * W)} ${n(178 + s * 0.5)}`).join('')} />
      <circle className="lines-demo__dot" cx={n(at / (path.length - 1) * W)} cy={n(178 + pulled * 0.5)} r="5" />
      <text className="lines-demo__small" x={W} y="214" textAnchor="end">1.5 seconds</text>
      <text className="lines-demo__small" x="0" y="214">0</text>
    </Figure>
  );
}

export const islands = { OneLine, ManyLines, BendAroundTitle, DotsDraw, PullLine };
