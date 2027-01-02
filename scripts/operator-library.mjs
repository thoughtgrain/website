/**
 * Build the drawings and the index for the Operator Design pages.
 *
 *   node scripts/operator-library.mjs <operator-design-repo>
 *
 * Run `python3 api/build.py` in that repo first. This reads its output
 * (dist-api/v1) for the list of machines, and the repo's frames for the
 * drawings, and writes:
 *
 *   public/opxy/art/<id>.svg            the drawing, without its header
 *   public/opxy/art/<id>-<n>-low.svg    control n at its lowest (and -high)
 *   public/opxy/art/rounds/<id>-<round>-v1.svg   the five drawings of each round
 *   src/opxy/library.json               everything the pages say, server only
 *   src/content/operator.json           ids and names, for routes and titles
 *
 * The header (names and values) is taken off each drawing and kept as text,
 * because the page sets it in type. The black background becomes the page's
 * own colour, so a drawing sits on the page with no box round it. They stay
 * SVG, so they're sharp at any size.
 *
 * The descriptions are written by hand, in src/opxy/machine-copy.txt. A machine
 * without one fails the run.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const REPO = process.argv[2] && path.resolve(process.argv[2]);
if (!REPO) { console.error('usage: node scripts/operator-library.mjs <operator-design-repo>'); process.exit(2); }
const ROOT = path.resolve(import.meta.dirname, '..');
const API = path.join(REPO, 'dist-api', 'v1');
const ART = path.join(ROOT, 'public', 'opxy', 'art');
const PAGE = '#100e0c'; // --od-page in src/css/operator-design.css
const KINDS = { engine: 'Synth', effect: 'Effect', player: 'Note player', drum: 'Drum', sampler: 'Sampler', sequencer: 'Sequencer', function: 'Track control' };

const json = (file) => JSON.parse(readFileSync(file, 'utf8'));

function readCopy() {
  const out = {};
  let at = null;
  for (const line of readFileSync(path.join(ROOT, 'src/opxy/machine-copy.txt'), 'utf8').split('\n')) {
    if (!line.trim() || line.startsWith('#')) continue;
    const control = line.match(/^ {2}(.+?) = ?(.*?) ?\|(?: (.*))?$/);
    if (control) {
      // A value in brackets is for a machine that only exists as a picture, where there's no header to read.
      const [, label, value] = control[1].match(/^(.+?)(?: \((.+)\))?$/);
      at.controls.push({ label, value, sound: control[2].trim(), drawing: (control[3] || '').trim() });
      continue;
    }
    const head = line.match(/^([a-z]+): (.+)$/);
    if (!head) throw new Error(`machine-copy.txt: can't read "${line}"`);
    at = out[head[1]] = { what: head[2], controls: [] };
  }
  return out;
}

/** The header's labels and values, left to right: { ratio: '2.00', … }. */
function headerOf(svg) {
  const cells = [...svg.matchAll(/<text[^>]*?matrix\(1 0 0 1 ([\d.]+) ([\d.]+)\)"[^>]*>([^<]*)<\/text>/g)]
    .map(([, x, y, text]) => ({ x: Number(x), y: Number(y), text })).filter((t) => t.y < 20).sort((a, b) => a.x - b.x);
  const out = [];
  for (let i = 0; i < 4; i += 1) {
    const name = cells.find((c) => c.x >= i * 120 && c.x < i * 120 + 60);
    const value = cells.find((c) => c.x >= i * 120 + 60 && c.x < (i + 1) * 120);
    out.push({ name: name?.text || '', value: value?.text || '' });
  }
  return out;
}

const bare = (svg) => svg
  .replace(/<text[^>]*?matrix\(1 0 0 1 [\d.]+ (?:\d|1\d)(?:\.\d+)?\)"[^>]*>[^<]*<\/text>\s*/g, '')
  // Some early machines show a second row of four controls just under the header.
  .replace(/<text[^>]*?matrix\(1 0 0 1 (?:5|65|125|185|245|305|365|425) 33\)"[^>]*>[^<]*<\/text>\s*/g, '')
  .replace(/<rect x="\d+" y="0" width="60" height="20"[^>]*\/>\s*/g, '')
  .replace(/font-family="UniversNextPro-Light"/g, 'font-family="Hanken Grotesk, Helvetica, Arial, sans-serif"')
  .replace(/#000000|#000(?![0-9a-f])/gi, PAGE)
  .replace(/<svg([^>]*?) width="480" height="220" viewBox="0 0 480 220"/, '<svg$1 width="1920" height="800" viewBox="0 20 480 200"')
  .replace(/\n\s*/g, '\n');

/**
 * The drawings from a round are shown small, where one-pixel lines nearly
 * vanish. So their lines are thicker and lighter than on a finished screen, and
 * the one I picked is orange: each grey becomes the same share of orange.
 */
const ORANGE = [255, 160, 130];
function small(svg, picked) {
  return bare(svg)
    .replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${Math.round(w * 17) / 10}"`)
    .replace(/#([0-9a-f]{2})\1\1\b/gi, (_, hex) => {
      const light = Math.min(1, 0.22 + (parseInt(hex, 16) / 255) * 0.97);
      const rgb = (picked ? ORANGE : [236, 232, 225]).map((c) => Math.round(c * light).toString(16).padStart(2, '0'));
      return `#${rgb.join('')}`;
    });
}

function findSvg(dir, name) {
  if (!existsSync(dir)) return null;
  const direct = path.join(dir, name);
  return existsSync(direct) ? direct : null;
}

const copy = readCopy();
// Everything is rebuilt except the two close-ups.
mkdirSync(ART, { recursive: true });
for (const f of readdirSync(ART)) if (!/^close-up/.test(f)) rmSync(path.join(ART, f), { recursive: true });
mkdirSync(path.join(ART, 'rounds'));

const list = json(path.join(API, 'machines.json'));
const machines = (Array.isArray(list) ? list : list.machines).filter((m) => m.origin !== 'library').map((m) => {
  const words = copy[m.id];
  if (!words) throw new Error(`machine-copy.txt has nothing for "${m.id}"`);
  const concept = m.origin === 'concept';
  const frames = path.join(REPO, concept ? 'concepts/machines' : 'screens', m.id, 'frames');
  const rest = findSvg(frames, 'rest.svg') || findSvg(path.join(API, 'images', m.id), 'rest.svg');
  const entry = { id: m.id, name: words.name || (m.id === 'musicbox' ? 'Music box' : m.id === 'spintop' ? 'Spinning top' : m.name), kind: KINDS[m.category], from: concept ? 'concept' : 'screen', what: words.what, art: null, controls: [] };
  let header = [];
  if (rest) {
    const svg = readFileSync(rest, 'utf8');
    header = headerOf(svg);
    writeFileSync(path.join(ART, `${m.id}.svg`), bare(svg));
    entry.art = `${m.id}.svg`;
  } else {
    // No vector file, so the picture is used. The page crops its header off.
    copyFileSync(path.join(API, m.image), path.join(ART, `${m.id}.webp`));
    entry.art = `${m.id}.webp`;
  }
  entry.controls = words.controls.map((c, i) => {
    const shown = header.find((h) => h.name.toLowerCase() === c.label.toLowerCase())
      || header.find((h) => h.name && c.label.toLowerCase().startsWith(h.name.toLowerCase().slice(0, 4))) || header[i] || {};
    const files = concept ? [`c${i + 1}-000.svg`, `c${i + 1}-100.svg`] : [`${c.label.toLowerCase()}-0.svg`, `${c.label.toLowerCase()}-100.svg`];
    const ends = files.map((f) => findSvg(frames, f));
    const control = { ...c, value: c.value || shown.value || '' };
    if (ends[0] && ends[1]) {
      control.ends = ends.map((file, k) => {
        const svg = readFileSync(file, 'utf8');
        const name = `${m.id}-${i + 1}-${k ? 'high' : 'low'}.svg`;
        writeFileSync(path.join(ART, name), bare(svg));
        const at = headerOf(svg);
        return { art: name, value: (at.find((h) => h.name === shown.name) || at[i] || {}).value || '' };
      });
    }
    return control;
  });
  return entry;
}).sort((a, b) => a.name.localeCompare(b.name));

const passes = json(path.join(API, 'passes.json'));
const all = Array.isArray(passes) ? passes : passes.passes;
const counts = { machines: machines.length, passes: all.length, drawings: all.reduce((n, p) => n + p.variants.length, 0), picked: all.filter((p) => p.decision?.variant).length };
for (const m of machines) {
  m.rounds = all.filter((p) => p.machine === m.id).sort((a, b) => a.number - b.number).map((p) => ({
    round: p.number,
    drawings: p.variants.map(({ variant }) => {
      const file = `rounds/${m.id}-${p.number}-${variant}.svg`;
      const source = path.join(REPO, 'screens', m.id, 'passes', p.id.split('/')[1], variant, 'rest.svg');
      writeFileSync(path.join(ART, file), small(readFileSync(source, 'utf8'), p.decision?.variant === variant));
      return file;
    }),
    // Which of the five I picked, from 1. Zero if I rejected them all, null if I haven't decided.
    picked: p.decision ? Number((p.decision.variant || 'v0').slice(1)) : null,
    reason: p.decision?.reason || '',
    at: p.decision?.at || p.created,
  }));
}
counts.chosen = machines.filter((m) => m.rounds.some((r) => r.picked)).length;
counts.concepts = machines.filter((m) => m.from === 'concept').length;
writeFileSync(path.join(ROOT, 'src/opxy/library.json'), `${JSON.stringify({ counts, machines }, null, 1)}\n`);
writeFileSync(path.join(ROOT, 'src/content/operator.json'), `${JSON.stringify({ _comment: 'Written by scripts/operator-library.mjs. Routes and page titles for /operator-design/.', machines: machines.map(({ id, name, kind, what }) => ({ id, name, kind, what })) }, null, 1)}\n`);
const files = readdirSync(ART, { recursive: true });
console.log(counts, files.length, 'drawings', (files.reduce((n, f) => n + statSync(path.join(ART, f)).size, 0) / 1e6).toFixed(1), 'MB');
console.log('no value:', machines.filter((m) => m.controls.some((c) => !c.value)).map((m) => m.id).join(', '));
console.log('with both ends:', machines.filter((m) => m.controls.some((c) => c.ends)).length);
