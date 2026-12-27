/**
 * live.jsx: the interactive figures in the MAGPIE posts.
 *
 * They follow the site's rules for figures (see demos.jsx and minty/live.jsx):
 * each is complete before any script runs, controls stay hidden until they
 * work, and what changes is said once in a live region. They borrow Minty's
 * frame, slider and buttons, so a figure looks like a figure everywhere.
 *
 * The sound and the pictures come from lib/magpie-dsp.js, which does the same
 * sums as the files in the posts. Nothing is a recording, so there's nothing
 * to fetch.
 */

import { useMemo, useState } from 'react';

import {
  CZ_LINE, CZ_STEP, DRUM_STEPS, RATE, bendAt, bentSine, chipSine, cz, czLine, drum, harmonics, outline, pickup, readAt, steady, tine, tineAt,
} from '../../lib/magpie-dsp.js';
import { useAnnouncer, useLive } from '../minty/hooks';
import { Frame, Range, Seg } from '../minty/parts';
import { usePlayer } from './audio';

const whole = (v) => String(Math.round(v));
const minus = (v) => String(v).replace('-', '−');

function Play({ player, make, label = 'Play' }) {
  return (
    <button type="button" className="mplay" onClick={() => player.start(make())}>
      {player.on ? 'Again' : label}
    </button>
  );
}

/** A filled waveform. The sentence under the figure says what it shows. */
function Wave({ samples, label, seconds, height = 130 }) {
  const path = useMemo(() => outline(samples, 640, height), [samples, height]);
  return (
    <div className="mfig__chart">
      <svg viewBox={`0 0 640 ${height + 18}`} role="img" aria-label={label}>
        <line className="mgrid" x1="0" x2="640" y1={height / 2} y2={height / 2} />
        <path className="pg-wave" d={path} />
        <text className="mtick" x="0" y={height + 14}>0</text>
        <text className="mtick" x="640" y={height + 14} textAnchor="end">{seconds}</text>
      </svg>
    </div>
  );
}

/* ----------------------------------------------------------- 1: getting set up */

const TOOLS = {
  mac: {
    label: 'Mac',
    open: 'Open Terminal: press ⌘ and Space, type Terminal, press Return.',
    get: ['xcode-select --install'],
    why: 'That’s Apple’s own set of tools for building programs. A window asks if you’re sure, and it takes a few minutes. It includes git and Python.',
  },
  windows: {
    label: 'Windows',
    open: 'Open PowerShell as administrator, run the first line, and restart. After that, open Ubuntu from the Start menu and do everything else in there.',
    get: ['wsl --install', 'sudo apt update && sudo apt install -y build-essential git python3 python3-venv'],
    why: 'WSL is a small Linux that lives inside Windows. MAGPIE is built for Linux, so this saves you a lot of trouble.',
  },
  linux: {
    label: 'Linux',
    open: 'Open a terminal. On Ubuntu and Debian:',
    get: ['sudo apt update && sudo apt install -y build-essential git python3 python3-venv'],
    why: 'Other kinds of Linux have the same things under similar names.',
  },
};
const SAME = [
  { what: 'Get the code', lines: ['git clone https://github.com/thoughtgrain/magpie', 'cd magpie/firmware'], why: 'A folder called magpie, with every version of everything in it.' },
  { what: 'Get the builder', lines: ['python3 -m venv ~/magpie-tools', 'source ~/magpie-tools/bin/activate', 'pip install ziglang'], why: 'It goes in a folder of its own, so it can’t upset anything else. Delete the folder and it’s gone.' },
  { what: 'Build it', lines: ['make web'], why: 'The first time takes a few minutes, and it doesn’t show how far it’s got.' },
  { what: 'Open it', lines: ['python3 -m http.server -d build/web'], why: 'Then go to http://localhost:8000 in your browser. Ctrl and C stops it.' },
];

function Commands({ lines }) {
  return <pre className="demo__code" tabIndex={0}><code>{lines.join('\n')}</code></pre>;
}

/** Your computer in, the exact lines to type out. */
export function SetupSteps({ caption }) {
  const live = useLive();
  const [os, setOs] = useState('mac');
  const { said, say } = useAnnouncer();
  const pick = (v) => { setOs(v); say(`Steps for ${TOOLS[v].label}`); };
  const first = TOOLS[os];
  return (
    <Frame
      kind="pg-setup" live={live} said={said} caption={caption}
      controls={<Seg k="os" label="Your computer" value={os} options={Object.entries(TOOLS).map(([k, v]) => [k, v.label])} onSelect={pick} />}
      after={(
        <details className="mfig__table">
          <summary>The first step on the other two</summary>
          {Object.entries(TOOLS).filter(([k]) => k !== os).map(([k, v]) => (
            <div className="pg-other" key={k}>
              <p>{`${v.label}. ${v.open}`}</p>
              <Commands lines={v.get} />
            </div>
          ))}
        </details>
      )}
    >
      <ol className="pg-steps">
        <li>
          <h3 className="pg-steps__head">{`Get the tools (${first.label})`}</h3>
          <p>{first.open}</p>
          <Commands lines={first.get} />
          <p>{first.why}</p>
        </li>
        {SAME.map((s) => (
          <li key={s.what}>
            <h3 className="pg-steps__head">{s.what}</h3>
            <Commands lines={s.lines} />
            <p>{s.why}</p>
          </li>
        ))}
      </ol>
    </Frame>
  );
}

const TARGETS = {
  browser: { label: 'A browser', cmd: 'make web', file: 'magpie.wasm', size: '2.1 MB', runs: 'Any browser, on anything', gives: 'Something you can play with a mouse' },
  unit: { label: 'An MPC Sample', cmd: 'make package', file: 'magpie-0.7.4-sd.zip', size: 'about 1.5 MB', runs: 'The unit, from its SD card', gives: 'The files that go on the SD card' },
  tests: { label: 'The tests', cmd: 'make check', file: 'magpie-tests', size: 'only for you', runs: 'Your own computer', gives: 'A program that checks MAGPIE still works' },
};

/** One pile of code, three things it can turn into. */
export function OneSource({ caption, files = 0, lines = 0, size }) {
  const live = useLive();
  const [to, setTo] = useState('browser');
  const { said, say } = useAnnouncer();
  const t = TARGETS[to];
  const read = `${t.cmd} turns those files into ${t.file}. It runs on: ${t.runs.toLowerCase()}.`;
  return (
    <Frame
      kind="pg-source" live={live} said={said} caption={caption} readout={read}
      controls={<Seg k="to" label="Build it for" value={to} options={Object.entries(TARGETS).map(([k, v]) => [k, v.label])} onSelect={(v) => { setTo(v); say(`${TARGETS[v].cmd}: ${TARGETS[v].gives}`); }} />}
    >
      <ol className="pg-flow">
        <li><span className="pg-flow__kicker">You write</span><b>{`${files} text files`}</b><span>{`about ${lines.toLocaleString('en-US')} lines`}</span></li>
        <li className="is-doing"><span className="pg-flow__kicker">You type</span><b><code>{t.cmd}</code></b><span>and the compiler reads them all</span></li>
        <li><span className="pg-flow__kicker">You get</span><b>{t.file}</b><span>{to === 'unit' && size ? size : t.size}</span></li>
      </ol>
      <p className="pg-gives">{t.gives}</p>
    </Frame>
  );
}

/* -------------------------------------------------------- 2: hitting a pad */

// hal/surface.hpp: kPadNotes. Pad 1 is the bottom left.
const PAD_NOTES = [37, 36, 42, 82, 40, 38, 46, 44, 48, 47, 45, 43, 49, 55, 51, 53];
const ROWS = [[13, 14, 15, 16], [9, 10, 11, 12], [5, 6, 7, 8], [1, 2, 3, 4]];
const hex = (n) => n.toString(16).toUpperCase().padStart(2, '0');

/** Pick a pad and how hard: the three numbers the panel really sends. */
export function PadBytes({ caption }) {
  const live = useLive();
  const [pad, setPad] = useState(4);
  const [hard, setHard] = useState(100);
  const { said, say, sayLater } = useAnnouncer();
  const note = PAD_NOTES[pad - 1];
  const read = (p, h) => `Pad ${p}, hit at ${h} out of 127, is ${hex(0x99)} ${hex(PAD_NOTES[p - 1])} ${hex(h)}.`;
  return (
    <Frame
      kind="pg-pad" live={live} said={said} caption={caption} readout={read(pad, hard)}
      controls={<Range k="hard" label="HOW HARD" value={hard} min={1} max={127} step={1} format={whole} onChange={(v) => { setHard(v); sayLater(read(pad, v)); }} />}
    >
      <div className="pg-pad">
        <div className="pg-pads" role="group" aria-label="Sixteen pads. Pad 1 is the bottom left.">
          {ROWS.flat().map((p) => (
            <button
              type="button" key={p} className="pg-pads__pad" disabled={!live}
              aria-pressed={p === pad ? 'true' : 'false'} aria-label={`Pad ${p}`}
              onClick={() => { setPad(p); say(read(p, hard)); }}
            >
              {p}
            </button>
          ))}
        </div>
        <dl className="pg-bytes">
          <div><dt>99</dt><dd><b>What happened</b><span>9 means a note began. The other 9 means it came from the pads</span></dd></div>
          <div><dt>{hex(note)}</dt><dd><b>Which pad</b><span>{`${note}, which is what an MPC has always called pad ${pad}`}</span></dd></div>
          <div><dt>{hex(hard)}</dt><dd><b>How hard</b><span>{`${hard} out of 127`}</span></dd></div>
        </dl>
      </div>
    </Frame>
  );
}

const STOPS = [
  { name: 'Decode', file: 'hal/surface.cpp', does: 'Three numbers go in, and out comes something with a name: a pad went down, it was this one, this hard.', code: `if (m.kind == K::NoteOn) {\n  e.type = Event::Type::PadDown;\n  e.value = m.data2;\n}` },
  { name: 'Doubt', file: 'ui/app.cpp', does: 'Did you mean it? Turning a knob shakes the pads a little, so a very light hit doesn’t count, and while a knob is turning it has to be a firmer one.', code: `if (phantom(ev, now)) return;\nif (stray(ev, now)) {` },
  { name: 'Decide', file: 'ui/pads.cpp', does: 'The same pad does different jobs on different screens. This is where it finds out which one you’re on.', code: `switch (view_) {\n  case View::Sound: …\n    sound_pad(p, down, vel);\n    break;` },
  { name: 'Which note', file: 'ui/views.cpp', does: 'Pad 4 isn’t a note yet. It might be a rim shot, or a D sharp, or the fourth piece of a loop. It depends on the sound.', code: `int note = keys_note(p);\n…\nplay_note(note, vel);` },
  { name: 'Start it', file: 'engine/sequencer.cpp', does: 'The track’s instrument is told a note has begun. It stores the note, and doesn’t make any sound yet.', code: `src_on(tr, note, vel);` },
  { name: 'Make it', file: 'engine/engine.cpp', does: 'On another thread, the sound comes round for its next 128 samples. It finds the new note waiting, works it out, and adds it to the mix.', code: `tr.lane[0]->process(l, r, n, c);` },
];

/** The six places one hit goes through, one at a time. */
export function PadPath({ caption }) {
  const live = useLive();
  const [at, setAt] = useState(0);
  const { said, say } = useAnnouncer();
  const s = STOPS[at];
  return (
    <Frame
      kind="pg-path" live={live} said={said} caption={caption}
      controls={<Seg k="stop" label="Where it’s got to" value={at} options={STOPS.map((x, i) => [i, `${i + 1} ${x.name}`])} onSelect={(v) => { setAt(v); say(`${STOPS[v].name}. ${STOPS[v].does}`); }} />}
      after={(
        <details className="mfig__table">
          <summary>All six, in a list</summary>
          <ol className="pg-list">{STOPS.map((x) => <li key={x.name}><b>{x.name}</b>{` (${x.file}). ${x.does}`}</li>)}</ol>
        </details>
      )}
    >
      <ol className="pg-dots" aria-hidden="true">{STOPS.map((x, i) => <li key={x.name} className={i < at ? 'is-done' : i === at ? 'is-here' : ''} />)}</ol>
      <div className="pg-stop">
        <p className="demo__path"><span className="demo__path-label">in</span>{' '}<code>{s.file}</code></p>
        <p className="pg-stop__does">{s.does}</p>
        <Commands lines={[s.code]} />
      </div>
    </Frame>
  );
}

const WORK = [['STRIKE', 9], ['LATTICE', 10], ['PIANO', 20], ['REVERB', 2]];
const PERIOD = (128 / RATE) * 1000;
const SCREEN = 50;

/** 2.9 milliseconds, and what fits in them. */
export function Deadline({ caption }) {
  const live = useLive();
  const [on, setOn] = useState(['STRIKE', 'LATTICE']);
  const [who, setWho] = useState('other');
  const { said, say } = useAnnouncer();
  const read = (list, w) => {
    const used = WORK.filter(([n]) => list.includes(n)).reduce((a, [, c]) => a + c, 0);
    const ms = (PERIOD * used) / 100;
    if (w === 'other') return `The sound takes ${ms.toFixed(1)} of the ${PERIOD.toFixed(1)} milliseconds there are.`;
    return `Now it’s late. While the screen is being sent, about ${Math.floor(SCREEN / PERIOD)} blocks of sound in a row don’t get made. You’d hear a gap, twenty times a second.`;
  };
  const toggle = (n) => { const next = on.includes(n) ? on.filter((x) => x !== n) : [...on, n]; setOn(next); say(read(next, who)); };
  let x = 0;
  const scale = 640 / (who === 'other' ? 100 : 200);
  return (
    <Frame
      kind="pg-deadline" live={live} said={said} caption={caption} readout={read(on, who)}
      controls={(
        <>
          <div className="mseg" role="group" aria-label="What’s playing">
            {WORK.map(([n]) => <button key={n} type="button" className="mseg__btn" aria-pressed={on.includes(n) ? 'true' : 'false'} onClick={() => toggle(n)}>{n}</button>)}
          </div>
          <Seg k="who" label="Who sends the picture to the screen?" value={who} options={[['other', 'Another thread'], ['same', 'The same one']]} onSelect={(v) => { setWho(v); say(read(on, v)); }} />
        </>
      )}
    >
      <div className="mfig__chart">
        <svg viewBox="0 0 640 92" role="img" aria-label={read(on, who)}>
          <rect className="pg-room" x="0" y="22" width={100 * scale} height="40" />
          {WORK.filter(([n]) => on.includes(n)).map(([n, c]) => {
            const from = x; x += c * scale;
            return <rect key={n} className="pg-work" x={from + 1} y="22" width={Math.max(1, c * scale - 2)} height="40" />;
          })}
          {who === 'same' && <rect className="pg-screen" x={x + 1} y="22" width={640 - x - 1} height="40" />}
          <line className="pg-line" x1={100 * scale} x2={100 * scale} y1="12" y2="72" />
          <text className="maxis" x={100 * scale - 6} y="10" textAnchor="end">{`the next block is due: ${PERIOD.toFixed(1)} ms`}</text>
          <text className="maxis" x="0" y="82">{who === 'same' ? 'the sound, then the screen, still going' : 'the sound'}</text>
        </svg>
      </div>
    </Frame>
  );
}

/* ---------------------------------------------------------------- 3: a drum */

/** Halving again and again, against the same amount each time. */
export function FadeShape({ caption }) {
  const live = useLive();
  const [half, setHalf] = useState(0.04);
  const [kind, setKind] = useState('halves');
  const { said, say, sayLater } = useAnnouncer();
  const player = usePlayer();
  const secs = 0.5;
  const level = (k, t, h) => (k === 'halves' ? 0.5 ** (t / h) : Math.max(0, 1 - t / (h * 5)));
  const make = () => {
    const out = new Float32Array(Math.round(secs * RATE));
    for (let i = 0; i < out.length; i += 1) out[i] = Math.sin((2 * Math.PI * 220 * i) / RATE) * level(kind, i / RATE, half) * 0.8;
    return out;
  };
  const line = (k) => Array.from({ length: 81 }, (_, i) => `${i ? 'L' : 'M'}${i * 8},${(8 + 120 * (1 - level(k, (i / 80) * secs, half))).toFixed(1)}`).join('');
  const read = (k, h) => (k === 'halves'
    ? `Every ${Math.round(h * 1000)} thousandths of a second it’s half as loud as it was. You can’t hear where it stops.`
    : 'It loses the same amount each time, so it reaches nothing and stops suddenly.');
  return (
    <Frame
      kind="pg-fade" live={live} said={said} caption={caption} readout={read(kind, half)}
      legend={[{ label: 'what you hear', role: 'accent' }, { label: 'the other one', role: 'context' }]}
      controls={(
        <>
          <Seg k="kind" label="How it fades" value={kind} options={[['halves', 'Halves'], ['line', 'Straight line']]} onSelect={(v) => { setKind(v); say(read(v, half)); }} />
          <Range k="half" label="HALF EVERY" value={half} min={0.01} max={0.12} step={0.005} format={(v) => `${Math.round(v * 1000)} ms`} onChange={(v) => { setHalf(v); sayLater(read(kind, v)); }} />
          <Play player={player} make={make} />
        </>
      )}
    >
      <div className="mfig__chart">
        <svg viewBox="0 0 640 148" role="img" aria-label="Loudness over half a second">
          <line className="mgrid" x1="0" x2="640" y1="128" y2="128" />
          <path className="mline mc-context" d={line(kind === 'halves' ? 'line' : 'halves')} strokeDasharray="4 5" />
          <path className="mline mc-accent" d={line(kind)} />
          <text className="mtick" x="0" y="144">0</text>
          <text className="mtick" x="640" y="144" textAnchor="end">half a second</text>
        </svg>
      </div>
    </Frame>
  );
}

const DRUM_CODE = [
  { at: 2, text: 'drop  = 0.5 ^ (age / 0.012)' },
  { at: 2, text: 'pitch = 50 + tone * 3 * drop' },
  { at: 0, until: 0, text: 'body  = sine(50)' },
  { at: 1, until: 1, text: 'body  = sine(50) * 0.001 ^ (age / decay)' },
  { at: 2, text: 'body  = sine(pitch * tune) * 0.001 ^ (age / decay)' },
  { at: 3, text: 'click = noise() * 0.001 ^ (age / 0.004) * snap / 100' },
  { at: 0, until: 2, text: 'out   = body' },
  { at: 3, text: 'out   = soft(body * 1.6 + click)' },
];
const DRUM_SAYS = [
  'A steady hum at 50 wobbles a second. If your speakers are small you may not hear it at all.',
  'The same hum, dying away. It’s a thud now, but a soft one, like something behind a wall.',
  'The pitch starts high and falls in a few hundredths of a second. It sounds like a kick now.',
  'A few thousandths of a second of hiss on the front, for the beater. Now you can hear it on a phone.',
];

/** THUMP, a line or two at a time, with its own knobs. */
export function DrumMaker({ caption, start = 3 }) {
  const live = useLive();
  const [step, setStep] = useState(start);
  const [decay, setDecay] = useState(400);
  const [tone, setTone] = useState(50);
  const [snap, setSnap] = useState(30);
  const { said, say, sayLater } = useAnnouncer();
  const player = usePlayer();
  const make = (secs) => drum({ step, decay: decay / 1000, tone, snap, seconds: secs });
  const picture = useMemo(() => drum({ step, decay: decay / 1000, tone, snap, seconds: 0.4 }), [step, decay, tone, snap]);
  const lines = DRUM_CODE.filter((l) => step >= l.at && (l.until == null || step <= l.until));
  const knob = (set, name) => (v) => { set(v); sayLater(`${name} ${Math.round(v)}`); };
  const names = ['1 Wobble', '2 Fade', '3 Fall', '4 Click'];
  return (
    <Frame
      kind="pg-drum" live={live} said={said} caption={caption} readout={DRUM_SAYS[step]}
      controls={(
        <>
          <Seg k="step" label="How much of it" value={step} options={DRUM_STEPS.map((_, i) => [i, names[i]])} onSelect={(v) => { setStep(v); say(DRUM_SAYS[v]); }} />
          <Play player={player} make={() => make(Math.max(0.5, step ? decay / 1000 : 0.5))} label="Hit it" />
          {step >= 1 && <Range k="decay" label="DECAY" value={decay} min={80} max={1200} step={10} format={whole} onChange={knob(setDecay, 'DECAY')} />}
          {step >= 2 && <Range k="tone" label="TONE" value={tone} min={0} max={100} step={1} format={whole} onChange={knob(setTone, 'TONE')} />}
          {step >= 3 && <Range k="snap" label="SNAP" value={snap} min={0} max={100} step={1} format={whole} onChange={knob(setSnap, 'SNAP')} />}
        </>
      )}
    >
      <Wave samples={picture} label={`The drum’s wave. ${DRUM_SAYS[step]}`} seconds="0.4 seconds" />
      <pre className="demo__code pg-code" tabIndex={0}><code>{lines.map((l) => <span key={l.text} className={l.at === step ? 'is-new' : ''}>{`${l.text}\n`}</span>)}</code></pre>
    </Frame>
  );
}

/* ----------------------------------------------------- 4: an electric piano */

const HZ = 130.81;

/** A tine in front of its pickup: how far it swings decides the sound. */
export function TineLab({ caption }) {
  const live = useLive();
  const [hit, setHit] = useState(0.5);
  const [voice, setVoice] = useState(50);
  const [hear, setHear] = useState('both');
  const { said, say, sayLater } = useAnnouncer();
  const player = usePlayer();
  const pick = hear === 'both';
  const wave = useMemo(() => tine({ hz: HZ, hit, voice, pick, seconds: 0.1 }), [hit, voice, pick]);
  const levels = useMemo(() => harmonics(wave, HZ, 8), [wave]);
  const { swing, off } = tineAt({ hz: HZ, hit, voice });
  const strong = levels.filter((x) => x > -24).length;
  const read = `${pick ? 'Through the pickup' : 'The tine by itself'}: ${strong} ${strong === 1 ? 'overtone you’d notice. A plain, round note' : `overtones you’d notice. ${strong < 4 ? 'Warm, with a little edge' : strong < 6 ? 'It’s starting to bark' : 'That’s the bark'}`}.`;
  // the left picture: across is where the tine is, up is how much of it the pickup hears
  const X = (at) => 150 + at * 34;
  const Y = (v) => 74 - v * 84;
  const curve = Array.from({ length: 101 }, (_, i) => -4.2 + i * 0.084).map((a, i) => `${i ? 'L' : 'M'}${X(a).toFixed(1)},${Y(pickup(a)).toFixed(1)}`).join('');
  const lo = Math.max(-4.2, off - swing);
  const hi = Math.min(4.2, off + swing);
  const used = Array.from({ length: 61 }, (_, i) => lo + ((hi - lo) * i) / 60).map((a, i) => `${i ? 'L' : 'M'}${X(a).toFixed(1)},${Y(pickup(a)).toFixed(1)}`).join('');
  const two = Math.round((RATE / HZ) * 2);
  const top = Math.max(...Array.from(wave.slice(0, two)).map(Math.abs), 1e-6);
  const cycle = Array.from({ length: 161 }, (_, i) => `${i ? 'L' : 'M'}${340 + i * 1.87},${(74 - (wave[Math.round((i / 160) * two)] / top) * 54).toFixed(1)}`).join('');
  return (
    <Frame
      kind="pg-tine" live={live} said={said} caption={caption} readout={read}
      table={{ head: ['overtone', 'level'], rows: levels.map((x, i) => [i ? `${i + 1} times the note` : 'the note itself', `${minus(x.toFixed(0))} dB`]) }}
      controls={(
        <>
          <Range k="hit" label="HOW HARD" value={hit} min={0.05} max={1} step={0.01} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => { setHit(v); sayLater(`How hard, ${Math.round(v * 100)} percent`); }} />
          <Range k="voice" label="VOICE" value={voice} min={0} max={100} step={1} format={whole} onChange={(v) => { setVoice(v); sayLater(`VOICE ${v}`); }} />
          <Seg k="hear" label="Hear" value={hear} options={[['tine', 'The tine alone'], ['both', 'Through the pickup']]} onSelect={(v) => { setHear(v); say(v === 'tine' ? 'The tine alone' : 'Through the pickup'); }} />
          <Play player={player} make={() => tine({ hz: HZ, hit, voice, pick, seconds: 3 })} label="Play a note" />
        </>
      )}
    >
      <div className="mfig__chart">
        <svg viewBox="0 0 640 262" role="img" aria-label={`Left: the pickup’s curve, and the part of it the tine swings across. Right: two turns of the wave that comes out. Below: its first eight overtones. ${read}`}>
          <text className="maxis" x="0" y="10">where the tine is</text>
          <text className="maxis" x="340" y="10">what comes out</text>
          <line className="mgrid" x1="0" x2="300" y1="74" y2="74" />
          <line className="mgrid" x1="340" x2="640" y1="74" y2="74" />
          <path className="mline mc-context" d={curve} />
          {pick && <path className="pg-used" d={used} />}
          <line className="pg-line" x1={X(off)} x2={X(off)} y1="20" y2="132" strokeDasharray="3 4" />
          <line className="pg-swing" x1={X(lo)} x2={X(hi)} y1="140" y2="140" />
          <circle className="mdot mc-accent" cx={X(lo)} cy="140" r="5" />
          <circle className="mdot mc-accent" cx={X(hi)} cy="140" r="5" />
          <path className="mline mc-accent" d={cycle} />
          {levels.map((x, i) => {
            const h = Math.max(1, (60 + x) * 1.1);
            return (
              <g key={i}>
                <rect className={x > -24 ? 'pg-bar is-loud' : 'pg-bar'} x={i * 80 + 8} y={240 - h} width="64" height={h} />
                <text className="mtick" x={i * 80 + 40} y="256" textAnchor="middle">{i ? `×${i + 1}` : 'note'}</text>
              </g>
            );
          })}
        </svg>
      </div>
    </Frame>
  );
}

/* ---------------------------------------------------------------- 5: the CZ */

const SHAPES = {
  saw: ['Saw', 'It rushes up the first half of the sine and strolls through the second'],
  square: ['Square', 'It rushes, waits at the top, rushes again and waits at the bottom'],
  pulse: ['Pulse', 'It rushes through the whole sine, then waits for the next one'],
  reso: ['Resonance', 'It keeps an even speed, but fits several sines into one wave and fades them out'],
};
const CZ_HZ = 130.81;

/** A sine, read at uneven speed. */
export function PhaseLab({ caption }) {
  const live = useLive();
  const [shape, setShape] = useState('saw');
  const [bend, setBend] = useState(70);
  const { said, say, sayLater } = useAnnouncer();
  const player = usePlayer();
  const bent = bend / 100;
  const levels = useMemo(() => harmonics(cz({ hz: CZ_HZ, shape, bend: bent, still: true, seconds: 0.1 }), CZ_HZ, 16), [shape, bent]);
  const strong = levels.filter((x) => x > -40).length;
  const read = bend === 0
    ? `BEND is at 0, so ${shape === 'reso' ? 'there’s one sine in each wave, fading as it goes' : 'it reads at an even speed and you get the sine back'}.`
    : `${SHAPES[shape][1]}. ${strong === 16 ? 'All 16' : strong} of the first 16 overtones are loud enough to matter.`;
  const places = Array.from({ length: 401 }, (_, i) => i / 401);
  const most = shape === 'reso' ? 1 + bent * 24 : 1;
  const path = places.map((p, i) => `${i ? 'L' : 'M'}${(p * 300).toFixed(1)},${(138 - (readAt(shape, p, bent, CZ_HZ) / most) * 116).toFixed(1)}`).join('');
  const wave = [...places, ...places].map((p, i) => `${i ? 'L' : 'M'}${(340 + (i / 802) * 300).toFixed(1)},${(80 - bentSine(shape, p, bent, CZ_HZ) * 56).toFixed(1)}`).join('');
  return (
    <Frame
      kind="pg-phase" live={live} said={said} caption={caption} readout={read}
      table={{ head: ['overtone', 'level'], rows: levels.map((x, i) => [i ? `${i + 1} times the note` : 'the note itself', `${minus(x.toFixed(0))} dB`]) }}
      controls={(
        <>
          <Range k="bend" label="BEND" value={bend} min={0} max={100} step={1} format={whole} onChange={(v) => { setBend(v); sayLater(`BEND ${v}`); }} />
          <Seg k="shape" label="Shape" value={shape} options={Object.entries(SHAPES).map(([k, v]) => [k, v[0]])} onSelect={(v) => { setShape(v); say(`${SHAPES[v][0]}. ${SHAPES[v][1]}.`); }} />
          <Play player={player} make={() => cz({ hz: CZ_HZ, shape, bend: bent, settle: 0.9, seconds: 2 })} label="Play a note" />
        </>
      )}
    >
      <div className="mfig__chart">
        <svg viewBox="0 0 640 262" role="img" aria-label={`Left: how far through the sine it has read, across one wave. A straight diagonal is an even speed. Right: two turns of the wave that comes out. Below: its first 16 overtones. ${read}`}>
          <text className="maxis" x="0" y="10">how far through the sine</text>
          <text className="maxis" x="340" y="10">what comes out</text>
          <line className="mgrid" x1="0" x2="300" y1="138" y2="138" />
          <line className="mgrid" x1="340" x2="640" y1="80" y2="80" />
          {shape !== 'reso' && <line className="pg-line" x1="0" x2="300" y1="138" y2="22" strokeDasharray="3 4" />}
          <path className="mline mc-accent" d={path} />
          <path className="mline mc-accent" d={wave} />
          {levels.map((x, i) => {
            const h = Math.max(1, (60 + x) * 1.45);
            return (
              <g key={i}>
                <rect className={x > -40 ? 'pg-bar is-loud' : 'pg-bar'} x={i * 40 + 4} y={240 - h} width="32" height={h} />
                <text className="mtick" x={i * 40 + 20} y="256" textAnchor="middle">{i ? i + 1 : 'note'}</text>
              </g>
            );
          })}
        </svg>
      </div>
    </Frame>
  );
}

const CZ_MOVES = {
  still: 'The wave stays as bent as it started, so every note is one steady buzz',
  fall: 'Each note starts bright and settles, like a plucked string',
  bounce: 'The bend opens again on every half beat, a bit less each time',
};

/** The same bass line, with the bend moving in different ways. */
export function CzFunk({ caption }) {
  const live = useLive();
  const [move, setMove] = useState('bounce');
  const [ring, setRing] = useState('off');
  const { said, say } = useAnnouncer();
  const player = usePlayer();
  const how = { bend: 0.9, settle: 0.7, bounce: move === 'bounce', still: move === 'still' };
  const read = `${CZ_MOVES[move]}.${ring === 'on' ? ' The second voice multiplies it, which adds the metal.' : ''}`;
  const high = Math.max(...CZ_LINE.map((n) => n[2]));
  const low = Math.min(...CZ_LINE.map((n) => n[2]));
  return (
    <Frame
      kind="pg-funk" live={live} said={said} caption={caption} readout={read}
      controls={(
        <>
          <Seg k="move" label="The bend" value={move} options={[['still', 'Stays'], ['fall', 'Falls'], ['bounce', 'Bounces']]} onSelect={(v) => { setMove(v); say(CZ_MOVES[v]); }} />
          <Seg k="ring" label="Ring modulation" value={ring} options={[['off', 'No ring mod'], ['on', 'Ring mod']]} onSelect={(v) => { setRing(v); say(`Ring modulation ${v}`); }} />
          <Play player={player} make={() => czLine({ ...how, ring: ring === 'on' ? 0.6 : 0 })} label="Play the bass line" />
        </>
      )}
    >
      <div className="mfig__chart">
        <svg viewBox="0 0 640 190" role="img" aria-label={`Two bars of a bass line, eight notes. Under each note, how bent its wave is from start to end. ${read}`}>
          <text className="maxis" x="0" y="10">the notes</text>
          <text className="maxis" x="0" y="76">how bent the wave is</text>
          <line className="mgrid" x1="0" x2="640" y1="184" y2="184" />
          {CZ_LINE.map(([at, long, key]) => {
            const x = at * 20;
            const w = long * 20 - 3;
            const top = Array.from({ length: 81 }, (_, i) => i / 80).map((q) => {
              const age = q * 0.999 * long * CZ_STEP;
              return `${(x + q * w).toFixed(1)},${(184 - (how.still ? how.bend : bendAt(age, how)) * 100).toFixed(1)}`;
            });
            return (
              <g key={at}>
                <rect className="pg-bar is-loud" x={x} y={50 - ((key - low) / (high - low)) * 30} width={w} height="6" />
                <path className="pg-wave" d={`M${x},184L${top.join('L')}L${x + w},184Z`} />
              </g>
            );
          })}
        </svg>
      </div>
    </Frame>
  );
}

const EIGHT = [['saw', 'Saw'], ['square', 'Square'], ['pulse', 'Pulse'], ['double', 'Double sine'], ['sawpls', 'Saw-pulse'], ['reso', 'Resonance 1'], ['reso2', 'Resonance 2'], ['reso3', 'Resonance 3']];
const NEAR = -40;

/** The CZ's chip and MAGPIE making the same wave, measured the way the post does it. */
export function CzCompare({ caption }) {
  const live = useLive();
  const [shape, setShape] = useState('saw');
  const [bend, setBend] = useState(75);
  const [off, setOff] = useState(0);
  const { said, say, sayLater } = useAnnouncer();
  const player = usePlayer();
  const bent = bend / 100;
  const mine = Math.max(0, bent - off / 100);
  const chip = useMemo(() => harmonics(steady(chipSine, shape, bent, CZ_HZ, 0.4), CZ_HZ, 16, 50), [shape, bent]);
  const ours = useMemo(() => harmonics(steady(bentSine, shape, mine, CZ_HZ, 0.4), CZ_HZ, 16, 50), [shape, mine]);
  const counted = chip.map((x) => x > NEAR);
  const worst = Math.max(...chip.map((x, i) => (counted[i] ? Math.abs(x - ours[i]) : 0)));
  const total = counted.filter(Boolean).length;
  const apart = worst < 0.005 ? 'less than 0.01' : worst.toFixed(worst < 1 ? 2 : 1);
  const read = `${total === 1 ? 'Only the note itself is' : `${total} of the first 16 overtones are`} loud enough to count. The biggest difference is ${apart} dB${worst > 1 ? ', which you could hear' : ', which is too small to hear'}.`;
  const line = (make, b, mid, tall) => Array.from({ length: 802 }, (_, i) => `${i ? 'L' : 'M'}${(i / 801 * 640).toFixed(1)},${(mid - make(shape, (i / 401) % 1, b, CZ_HZ) * tall).toFixed(1)}`).join('');
  return (
    <Frame
      kind="pg-compare" live={live} said={said} caption={caption} readout={read}
      table={{ head: ['overtone', 'CZ chip', 'MAGPIE', 'difference'], rows: chip.map((x, i) => [i ? `${i + 1} times the note` : 'the note itself', `${minus(x.toFixed(2))} dB`, `${minus(ours[i].toFixed(2))} dB`, counted[i] ? `${Math.abs(x - ours[i]).toFixed(2)} dB` : 'too quiet to count']) }}
      controls={(
        <>
          <Seg k="shape" label="Wave" value={shape} options={EIGHT} onSelect={(v) => { setShape(v); say(EIGHT.find(([k]) => k === v)[1]); }} />
          <Range k="bend" label="BEND" value={bend} min={0} max={100} step={1} format={whole} onChange={(v) => { setBend(v); sayLater(`BEND ${v}`); }} />
          <Range k="off" label="MAGPIE BENT LESS BY" value={off} min={0} max={30} step={1} format={whole} onChange={(v) => { setOff(v); sayLater(`MAGPIE bent less by ${v}`); }} />
          <Play player={player} make={() => steady(chipSine, shape, bent, CZ_HZ, 1.2)} label="Play the chip" />
          <Play player={player} make={() => steady(bentSine, shape, mine, CZ_HZ, 1.2)} label="Play MAGPIE" />
        </>
      )}
    >
      <div className="mfig__chart">
        <svg viewBox="0 0 640 284" role="img" aria-label={`Two turns of the wave, the CZ chip’s as a wide pale line and MAGPIE’s as a thin line on top. Below, the first 16 overtones of each, side by side. ${read}`}>
          <text className="maxis" x="0" y="10">the wave: wide line is the chip, thin line is MAGPIE</text>
          <line className="mgrid" x1="0" x2="640" y1="76" y2="76" />
          <path className="pg-chip" d={line(chipSine, bent, 76, 52)} />
          <path className="mline mc-accent" d={line(bentSine, mine, 76, 52)} />
          <text className="maxis" x="0" y="154">the overtones: chip on the left, MAGPIE on the right</text>
          {chip.map((x, i) => {
            const a = Math.max(1, (60 + x) * 1.6);
            const b = Math.max(1, (60 + ours[i]) * 1.6);
            return (
              <g key={i}>
                <rect className="pg-chipbar" x={i * 40 + 4} y={262 - a} width="15" height={a} />
                <rect className="pg-bar is-loud" x={i * 40 + 21} y={262 - b} width="15" height={b} />
                <text className="mtick" x={i * 40 + 20} y="278" textAnchor="middle">{i ? i + 1 : 'note'}</text>
              </g>
            );
          })}
        </svg>
      </div>
    </Frame>
  );
}

/* ---------------------------------------------------- 6: backwards, with a test */

const PATTERNS = {
  short: { label: 'Short notes', notes: [{ s: 0, n: 1 }, { s: 3, n: 1 }, { s: 4, n: 1 }, { s: 10, n: 1 }] },
  long: { label: 'One long note', notes: [{ s: 0, n: 1 }, { s: 4, n: 4 }, { s: 10, n: 1 }] },
};
const LENGTH = 16;
const first = (notes) => notes.map(({ s, n }, k) => ({ s: LENGTH - 1 - s, n, k }));
const fixed = (notes) => notes.map(({ s, n }, k) => ({ s: LENGTH - s - n, n, k }));

function Steps({ notes, label }) {
  return (
    <svg className="pg-grid" viewBox="0 0 640 46" role="img" aria-label={`${label}: ${notes.map(({ s, n }) => (n > 1 ? `a long note on steps ${s + 1} to ${s + n}` : `step ${s + 1}`)).join(', ')}`}>
      {Array.from({ length: LENGTH }, (_, i) => <rect key={i} className="pg-cell" x={i * 40 + 1} y="1" width="38" height="30" />)}
      {notes.map(({ s, n, k = 0 }) => {
        const shown = Math.min(n, LENGTH - s);
        return <rect key={`${s}-${n}-${k}`} className={n > 1 ? 'pg-note is-long' : 'pg-note'} x={s * 40 + 5} y="6" width={shown * 40 - 10} height="20" rx="3" />;
      })}
      {[0, 4, 8, 12].map((i) => <text key={i} className="mtick" x={i * 40 + 20} y="44" textAnchor="middle">{i + 1}</text>)}
    </svg>
  );
}

/** Turn a pattern round, the obvious way and the right way. */
export function ReverseLab({ caption }) {
  const live = useLive();
  const [which, setWhich] = useState('long');
  const [code, setCode] = useState('first');
  const { said, say } = useAnnouncer();
  const notes = PATTERNS[which].notes.map((x, k) => ({ ...x, k }));
  const read = (w, c) => {
    if (c === 'fixed') return 'Every note takes up the same room as before, from the other end.';
    return w === 'short' ? 'This is right, because every note is one step long.' : 'The long note was on steps 5 to 8, so backwards it should be on 9 to 12. It starts on 12 instead.';
  };
  return (
    <Frame
      kind="pg-reverse" live={live} said={said} caption={caption} readout={read(which, code)}
      controls={(
        <>
          <Seg k="which" label="The pattern" value={which} options={Object.entries(PATTERNS).map(([k, v]) => [k, v.label])} onSelect={(v) => { setWhich(v); say(read(v, code)); }} />
          <Seg k="code" label="The code" value={code} options={[['first', 'First try'], ['fixed', 'Fixed']]} onSelect={(v) => { setCode(v); say(read(which, v)); }} />
        </>
      )}
    >
      <p className="pg-gridlabel">Before</p>
      <Steps notes={notes} label="Before" />
      <p className="pg-gridlabel">Backwards</p>
      <Steps notes={(code === 'first' ? first : fixed)(notes)} label="Backwards" />
    </Frame>
  );
}

/** What islands/client.jsx hydrates for the `magpie/…` islands. */
export const islands = {
  SetupSteps, OneSource, PadBytes, PadPath, Deadline, FadeShape, DrumMaker, TineLab, PhaseLab, CzFunk, CzCompare, ReverseLab,
};
