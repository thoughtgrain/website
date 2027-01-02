/**
 * OperatorDesign.jsx: /operator-design/ and /operator-design/:machine/
 *
 * The project's own pages, laid out like a printed manual. The machines, their
 * values and their descriptions come from src/opxy/library.json, which
 * scripts/operator-library.mjs writes. It's there only during the server
 * render, so the pages say so if it's missing.
 *
 * The case study (/projects/operator-design/) and the step-by-step records
 * (/projects/operator-design-demo/) are separate, and linked from here.
 */

import library from '../operator-library';
import Link from '../Link';
import { assetUrl } from '../opxy.js';
import {
  ControlStrip, Drawing, DrawingGrid, Intro, Labels, MachineList, Rights, Row, WideDrawing,
} from '../components/operator-design/parts';

const FONT = 'https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@300;400&display=swap';

function Page({ children }) {
  return (
    <main id="main" className="od">
      {/* Only these pages use this typeface, so only they load it. */}
      <link rel="stylesheet" href={FONT} />
      {children}
      <Rights />
    </main>
  );
}

const Missing = () => <main id="main"><div className="container section"><h1>Operator Design</h1><p>The machines are missing from this build.</p></div></main>;

const DRILL_IDEAS = [
  ['The wood shaving', 'A long curl of wood'], ['The gear, close up', 'A gear wheel, cropped'], ['The whole drill', 'A carpenter’s brace'],
  ['The gears and handle', 'A hand drill with its gear'], ['The drilled wood', 'A cut block of plywood'],
];

/** The five drawings from Drill's second round. The third is the one I picked. */
function DrillIdeas() {
  return (
    <div className="od-cells od-cells--small" style={{ '--n': 5 }}>
      {DRILL_IDEAS.map(([text, alt], i) => (
        <figure className="od-cell" key={text}>
          <Drawing file={`drill-idea-${i + 1}.svg`} alt={alt} />
          <figcaption><span className={i === 2 ? 'od-mark' : 'od-dim'}>{i === 2 ? '3, picked' : i + 1}</span><br />{text}</figcaption>
        </figure>
      ))}
    </div>
  );
}

export function OperatorDesign() {
  if (!library) return <Missing />;
  const { machines, counts } = library;
  const get = (id) => machines.find((m) => m.id === id);
  const ferris = get('ferris');
  const cars = ferris.controls[0];

  return (
    <Page>
      <header>
        <Row className="od-title">
          <h1 className="od-c6">Operator Design</h1>
          <p className="od-c2 od-half">A visual language generator for the <span className="od-nowrap">OP-XY</span></p>
          <p className="od-c2 od-half">{counts.machines} machines, {counts.drawings} drawings</p>
          <p className="od-c2 od-dim">Started October 2026</p>
        </Row>
        <WideDrawing machine={get('span')}>Makes the sound of a long metal structure with many strings. The drawing is a suspension bridge.</WideDrawing>
      </header>

      <Row as="nav" aria-label="On this page">
        <a className="od-c3 od-half" href="#about">About</a>
        <a className="od-c3 od-half" href="#machines">All machines</a>
        <a className="od-c3 od-half" href="#process">Design process</a>
        <Link className="od-c3 od-half" to="/projects/operator-design/">Case study</Link>
      </Row>

      <section aria-labelledby="about">
        <Intro id="about" title="About this project">
          <p>Operator Design is a visual language generator for the OP-XY, a portable synthesizer and sequencer made by Teenage Engineering. You describe a synth, effect or sequencer and its four controls. An AI agent then draws five screens for it, and you pick one.</p>
          <p>Every drawing follows the same written rules: line drawings, eight greys, one brightest part, and a visible change for each control. A checking tool measures each drawing against those rules, so new screens match the existing ones.</p>
          <p>There are {counts.machines} machines so far. For {counts.chosen} of them, I picked a drawing from rounds of five and wrote down why. Another {counts.concepts} are concepts with one drawing each. The other {counts.machines - counts.chosen - counts.concepts} are early designs, or ones where I haven’t picked a final drawing yet.</p>
        </Intro>
      </section>

      <WideDrawing machine={get('train')} />

      <Row as="section" tall aria-labelledby="parts">
        <h2 id="parts" className="od-c12">Parts of a screen</h2>
        <figure className="od-c8">
          <div className="od-screen">
            <img src={assetUrl('art/close-up-hourglass.webp')} alt="The Hourglass screen: a header with four values, above an hourglass" width="2400" height="1100" loading="lazy" decoding="async" />
            <Labels items={[{ text: '1', x: 100, y: 4.6 }, { text: '2', x: 62, y: 35 }, { text: '3', x: 53.6, y: 64 }, { text: '4', x: 64, y: 88 }]} />
          </div>
          <figcaption className="od-dim">Hourglass, an effect. 480 by 220 pixels, in eight greys.</figcaption>
        </figure>
        <ol className="od-c4 od-key">
          <li><span>The header shows four controls and their values. Every machine has the same header.</span></li>
          <li><span>The drawing shows how the machine changes the sound. Here, the sand stands for a short piece of audio.</span></li>
          <li><span>The most important part is drawn in the lightest grey.</span></li>
          <li><span>Each control changes one part of the drawing. Hold changes the height of this pile of sand, and Spray flattens it.</span></li>
        </ol>
        <ControlStrip controls={get('hourglass').controls} />
      </Row>

      <DrawingGrid machines={[get('spring'), get('umbrella')]} />
      <DrawingGrid machines={[get('crane'), get('musicbox'), get('reel')]} />

      <Row as="section" tall aria-labelledby="machines" data-od-search>
        <h2 id="machines" className="od-c5">All {counts.machines} machines</h2>
        <div className="od-c6 od-end" data-od-field hidden>
          <label className="od-dim" htmlFor="od-find">Search by name, category or what it does</label>
          <input id="od-find" className="od-search" type="search" placeholder="Reverb" autoComplete="off" />
          <p className="od-dim od-search__count" role="status" />
        </div>
        <MachineList machines={machines} />
      </Row>

      <article>
        <img className="od-close-up" src={assetUrl('art/close-up-abacus.webp')} alt="Part of the Abacus screen, close enough to see its square pixels" width="2800" height="1925" loading="lazy" decoding="async" />
        <Row className="od-row--caption">
          <h3 className="od-c3 od-half"><Link to="/operator-design/abacus/">Abacus</Link></h3>
          <span className="od-c3 od-half od-dim">Note player, close up</span>
          <p className="od-c6">{get('abacus').what} This close-up shows the individual pixels.</p>
          <ControlStrip controls={get('abacus').controls} />
        </Row>
      </article>

      <section aria-labelledby="test">
        <Intro id="test" title="Control test">
          <p>Turning a control has to change the drawing enough to see. I measure each one at both ends of its range, and if too few pixels change, I redraw it. These three drawings show the Cars control on Ferris at its lowest, middle and highest settings.</p>
        </Intro>
        <div className="od-cells" style={{ '--n': 3 }}>
          <figure className="od-cell"><Drawing file={cars.ends[0].art} alt={`A ferris wheel with ${cars.ends[0].value} cars`} /><figcaption>Lowest, {cars.ends[0].value} cars</figcaption></figure>
          <figure className="od-cell"><Drawing file="ferris.svg" alt={`A ferris wheel with ${cars.value} cars`} /><figcaption>Middle, {cars.value} cars</figcaption></figure>
          <figure className="od-cell"><Drawing file={cars.ends[1].art} alt={`A ferris wheel with ${cars.ends[1].value} cars`} /><figcaption>Highest, {cars.ends[1].value} cars</figcaption></figure>
        </div>
        <Row className="od-row--caption"><p className="od-c12">All Ferris controls. Cars is the one changing above.</p><ControlStrip controls={ferris.controls} highlight="Cars" /></Row>
      </section>

      <section aria-labelledby="process">
        <Intro id="process" title="Design process">
          <p>Each round produces five different drawings for the same sound. I pick one and write down why, or reject all five and say what’s wrong. These are the five for Drill, a synth with four controls: Ratio, Teeth, Wear and Bite. <Link to="/operator-design/drill/">See the finished Drill screen</Link></p>
        </Intro>
        <DrillIdeas />
      </section>

      <section aria-labelledby="drawings">
        <Intro id="drawings" title={`All ${counts.drawings} drawings`}>
          <p>This is every drawing from the {counts.passes} rounds so far. The {counts.picked} in orange are the ones I picked. I keep the rejected ones too, because the reasons I rejected them help with the next drawing.</p>
        </Intro>
        <picture>
          <source media="(max-width: 820px)" srcSet={assetUrl('art/all-tall.webp')} width="1400" height="3201" />
          <img className="od-sheet" src={assetUrl('art/all-wide.webp')} alt={`${counts.drawings} small line drawings in a grid, with ${counts.picked} of them in orange`} width="3840" height="2488" loading="lazy" decoding="async" />
        </picture>
      </section>

      <Row as="section" tall aria-labelledby="results">
        <h2 id="results" className="od-c5">Results</h2>
        <div className="od-c6 od-end">
          <table className="od-results">
            <thead><tr><td /><th scope="col">Before</th><th scope="col">After</th></tr></thead>
            <tbody>
              <tr><th scope="row">First rounds with a pick</th><td>12 of 27</td><td>12 of 14</td></tr>
              <tr><th scope="row">Drawings of orbits or star charts</th><td>27 of 150</td><td>0 of 85</td></tr>
            </tbody>
          </table>
          <p className="od-read">Between before and after, I changed the instructions for the AI. Each drawing now starts from how the machine makes its sound, not from a visual style. An AI reviewer also ranks each set of five. Its first choice matched mine 9 times out of 24, so I still pick every drawing myself.</p>
        </div>
      </Row>

      <WideDrawing machine={get('semaphore')} />
    </Page>
  );
}

/** Where the lines on a large drawing point. Only for machines I've placed by hand. */
const LABELS = {
  drill: [{ x: 26, y: 74 }, { x: 60, y: 46, before: true }, { x: 88.3, y: 41, before: true }, { x: 97.2, y: 34, before: true }],
};

const month = (at) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
/**
 * The records were typed about "the owner", and call the drawings v1 to v5 or
 * "pick 1". On my own site that's me, and they're drawings.
 */
const mine = (text) => {
  const t = text.replace(/^Owner: /, '').replace(/^Owner's idea: /, 'My idea: ').replace(/\bpick \d is\b/gi, 'this drawing is').replace(/\bpick \d\b/gi, 'this drawing').replace(/\bv([1-5])\b/g, 'drawing $1').replace(/^Liked\b/, 'I like').replace(/\bOwner likes\b/g, 'I like').replace(/\bThe owner liked\b/g, 'I liked').replace(/\bthe owner\b/gi, 'I');
  return t[0].toUpperCase() + t.slice(1) + (/[.!?]$/.test(t) ? '' : '.');
};

export function OperatorMachine({ route }) {
  if (!library) return <Missing />;
  const id = route.split('/').filter(Boolean)[1];
  const { machines } = library;
  const at = machines.findIndex((m) => m.id === id);
  const m = machines[at];
  const previous = machines[(at - 1 + machines.length) % machines.length];
  const next = machines[(at + 1) % machines.length];
  const labels = LABELS[id] && LABELS[id].map((l, i) => ({ ...l, text: m.controls[i].label, value: m.controls[i].value }));
  const hasEnds = m.controls.some((c) => c.ends);

  return (
    <Page>
      <header>
        <Row className="od-title">
          <h1 className="od-c6">{m.name}</h1>
          <p className="od-c2 od-half"><Link to="/operator-design/">Operator Design</Link></p>
          <p className="od-c2 od-half">{m.kind}</p>
          <p className="od-c2 od-dim">{m.from === 'concept' ? 'Concept, one drawing' : m.rounds ? `${m.rounds} ${m.rounds > 1 ? 'rounds' : 'round'} of five drawings` : 'Early design'}</p>
        </Row>
        <div className="od-hero">
          <Drawing file={m.art} eager alt={`The ${m.name} drawing`} />
          {labels && <Labels items={labels} side="bottom" />}
        </div>
      </header>

      <section aria-labelledby="about">
        <Intro id="about" title="About this screen"><p>{m.what}</p></Intro>
      </section>

      {m.controls.length > 0 && (
        <section aria-labelledby="controls">
          <Row><h2 id="controls" className="od-c12">Controls</h2></Row>
          {!hasEnds && <Row><ControlStrip controls={m.controls} /></Row>}
          {hasEnds && m.controls.map((c) => (
            <Row className="od-control" key={c.label}>
              <h3 className="od-c2">{c.label}</h3>
              <dl className="od-c4">
                <div><dt className="od-dim">Value</dt><dd>{c.value}</dd></div>
                {c.sound && <div><dt className="od-dim">Sound</dt><dd>{c.sound}</dd></div>}
                {c.drawing && <div><dt className="od-dim">Drawing</dt><dd>{c.drawing}</dd></div>}
              </dl>
              {c.ends ? c.ends.map((end, i) => (
                <figure className="od-c3 od-half" key={end.art}>
                  <Drawing file={end.art} alt={`${m.name} with ${c.label} at its ${i ? 'highest' : 'lowest'}`} />
                  <figcaption>{i ? 'Highest' : 'Lowest'}, {end.value}</figcaption>
                </figure>
              )) : null}
            </Row>
          ))}
        </section>
      )}

      {id === 'drill' && (
        <section aria-labelledby="options">
          <Row><h2 id="options" className="od-c12">Second round of drawings</h2></Row>
          <DrillIdeas />
        </section>
      )}

      {m.picks.length > 0 && (
        <Row as="section" tall aria-labelledby="decisions">
          <h2 id="decisions" className="od-c5">Decisions</h2>
          <div className="od-c6 od-end">
            <ol className="od-decisions">
              {m.picks.map((p) => (
                <li key={p.round}>
                  <p className="od-dim">Round {p.round}, {month(p.at)}. {p.result === 'rejected' ? 'Rejected all five.' : `Picked drawing ${String(p.variant).replace('v', '')}.`}</p>
                  <p className="od-read">{mine(p.reason)}</p>
                </li>
              ))}
            </ol>
            <p><Link to={`/projects/operator-design-demo/${id}/`}>See every step for {m.name}</Link></p>
          </div>
        </Row>
      )}

      <Row as="nav" aria-label="More machines">
        <Link className="od-c6 od-half" to={`/operator-design/${previous.id}/`}>Previous, {previous.name}</Link>
        <Link className="od-c6 od-half od-right" to={`/operator-design/${next.id}/`}>Next, {next.name}</Link>
      </Row>
    </Page>
  );
}
