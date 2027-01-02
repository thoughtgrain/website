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

import { Fragment } from 'react';
import library from '../operator-library';
import Link from '../Link';
import { assetUrl } from '../opxy.js';
import {
  AllRounds, ControlStrip, Drawing, DrawingGrid, Intro, Labels, MachineList, Rights, Round, Row, Step, WideDrawing,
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

/** Published from the operator-design repo by its own workflow. */
const API = 'https://thoughtgrain.github.io/operator-design/v1/';
const API_FILES = [
  ['index.json', 'The list of files, the totals and when they were built'],
  ['machines.json', 'Every machine, with its category, controls and picture'],
  ['machines/drill.json', 'Everything about one machine. Change “drill” to any id in the list'],
  ['passes.json', 'Every round of five drawings, with what I decided and why'],
  ['search.json', 'A search index for the machines, rounds and rules'],
  ['guides/protocol.md', 'The steps for drawing a screen, as plain text. The other guides are beside it'],
  ['guidelines.json', 'All the written rules, split by heading'],
  ['patterns.json', 'Types of drawing, and when to use each one'],
];
const API_EXAMPLE = `const api = '${API}';
const response = await fetch(api + 'machines.json');
const { machines } = await response.json();

const drums = machines.filter((m) => m.category === 'drum');
const picture = api + drums[0].image;`;

/** What each drawing shows, for the rounds the main page walks through. */
const NAMES = {
  'drill-1': ['A toothed wheel', 'Two gears and the sound wave', 'The sound wave as a road plan', 'The wheel, unrolled', 'A set of gears'],
  'drill-2': ['The wood shaving', 'The gear, close up', 'The whole drill', 'The gears and handle', 'The drilled wood'],
};

/** Where the lines on a large drawing point. Only for machines I've placed by hand. */
const LABELS = {
  drill: [{ x: 26, y: 74 }, { x: 60, y: 46, before: true }, { x: 88.3, y: 41, before: true }, { x: 97.2, y: 34, before: true }],
};

const labelsFor = (m) => (LABELS[m.id] || []).map((l, i) => ({ ...l, text: m.controls[i].label, value: m.controls[i].value }));

export function OperatorDesign() {
  if (!library) return <Missing />;
  const { machines, counts } = library;
  const get = (id) => machines.find((m) => m.id === id);
  const drill = get('drill');
  const bite = drill.controls[3];

  return (
    <Page>
      <header>
        <Row className="od-title">
          <h1 className="od-c6">Operator Design</h1>
          <p className="od-c6 od-lead">A visual language generator for the <span className="od-nowrap">OP-XY</span>, a portable synthesizer and sequencer made by Teenage Engineering. You describe a synth, effect or sequencer and its four controls. An AI agent draws five screens for it, and you pick one.</p>
        </Row>
        <Row as="nav" className="od-nav" aria-label="On this page">
          <a href="#process">How it works</a>
          <a href="#parts">Parts of a screen</a>
          <a href="#examples">Examples</a>
          <a href="#machines">All {counts.machines} machines</a>
          <a href="#drawings">All {counts.drawings} drawings</a>
          <a href="#results">Results</a>
          <a href="#api">API</a>
          <Link to="/projects/operator-design/">Case study</Link>
        </Row>
        <Row>
          <h2 className="od-c6 od-example">Example: Drill</h2>
          <p className="od-c6">This is a finished screen for a synth called Drill. The orange lines show which part of the drawing each of its four controls changes.</p>
        </Row>
        <div className="od-hero od-hero--inside">
          <Drawing file={drill.art} eager alt="An old hand drill going into a block of wood" />
          <Labels items={labelsFor(drill)} side="bottom" />
        </div>
      </header>

      <section aria-labelledby="process">
        <Intro id="process" title="How it works">
          <p>These are the four steps that made the Drill screen. Every machine with rounds of drawings went through the same ones.</p>
        </Intro>
        <ol>
          <Step number="1" title="Describe the machine" text={<p>I write down what the machine does and choose its four controls. {drill.what.replace('A synth that makes', 'Drill is a synth that makes')}</p>}>
            <Row className="od-row--caption"><ControlStrip controls={drill.controls} /></Row>
          </Step>
          <Step number="2" title="Draw five ideas" text={<p>The AI agent draws five different ideas for the same sound. For Drill, the first five were mostly gears and waves. I rejected all of them and asked for something true to the name: an old hand drill with a crank.</p>}>
            <Round machine={drill} round={drill.rounds[0]} names={NAMES['drill-1']} />
          </Step>
          <Step number="3" title="Pick one" text={<p>The second round was about a real drill. I picked the third drawing and wrote down why: it was the best of the five, but it needed to be easier to read. That note goes to the agent, which cleans up the drawing.</p>}>
            <Round machine={drill} round={drill.rounds[1]} names={NAMES['drill-2']} />
          </Step>
          <Step number="4" title="Test the controls" text={<p>Turning a control has to change the drawing enough to see. A tool measures each one at both ends of its range, and if too few pixels change, the agent redraws it. This is the Bite control. As it goes up, the drill goes deeper into the wood.</p>}>
            <div className="od-cells" style={{ '--n': 3 }}>
              <figure className="od-cell"><Drawing file={bite.ends[0].art} alt="The drill touching the wood" /><figcaption>Lowest, {bite.ends[0].value}</figcaption></figure>
              <figure className="od-cell"><Drawing file={drill.art} alt="The drill partly into the wood" /><figcaption>Starting value, {bite.value}</figcaption></figure>
              <figure className="od-cell"><Drawing file={bite.ends[1].art} alt="The drill deep in the wood" /><figcaption>Highest, {bite.ends[1].value}</figcaption></figure>
            </div>
            <Row><p className="od-c12"><Link to="/operator-design/drill/">See all four Drill controls</Link></p></Row>
          </Step>
        </ol>
      </section>

      <section aria-labelledby="parts">
        <Intro id="parts" title="Parts of a screen">
          <p>Every drawing follows the same written rules: line drawings, eight greys, one brightest part, and a visible change for each control. That’s why a screen for a reverb and a screen for a drum look like they belong together. This one is Hourglass, an effect.</p>
        </Intro>
        <Row className="od-row--caption">
          <figure className="od-c8">
            <div className="od-screen">
              <img src={assetUrl('art/close-up-hourglass.webp')} alt="The Hourglass screen: a header with four values, above an hourglass" width="2400" height="1100" loading="lazy" decoding="async" />
              <Labels items={[{ text: '1', x: 100, y: 4.6 }, { text: '2', x: 62, y: 35 }, { text: '3', x: 53.6, y: 64 }, { text: '4', x: 64, y: 88 }]} />
            </div>
            <figcaption className="od-dim">The whole screen is 480 by 220 pixels.</figcaption>
          </figure>
          <ol className="od-c4 od-key">
            <li><span>The header shows four controls and their values. Every machine has the same header.</span></li>
            <li><span>The drawing shows how the machine changes the sound. Here, the sand stands for a short piece of audio.</span></li>
            <li><span>The most important part is drawn in the lightest grey.</span></li>
            <li><span>Each control changes one part of the drawing. Hold changes the height of this pile of sand, and Spray flattens it.</span></li>
          </ol>
        </Row>
        <Row>
          <p className="od-c12">Close up, you can see the individual pixels. This is part of <Link to="/operator-design/abacus/">Abacus</Link>, which plays a chord from one key. Each row of beads is one note.</p>
        </Row>
        <img className="od-close-up" src={assetUrl('art/close-up-abacus.webp')} alt="Part of the Abacus screen, close enough to see its square pixels" width="2800" height="1925" loading="lazy" decoding="async" />
      </section>

      <section aria-labelledby="examples">
        <Intro id="examples" title="Examples">
          <p>Each machine gets a drawing of something that works the way its sound does. A reverb is two springs, and a sequencer is a train that plays a step each time a car reaches the middle of the bridge.</p>
        </Intro>
        <WideDrawing machine={get('train')} />
        <DrawingGrid machines={[get('spring'), get('umbrella')]} />
        <DrawingGrid machines={[get('crane'), get('musicbox'), get('reel')]} />
        <WideDrawing machine={get('span')} />
      </section>

      <Row as="section" tall aria-labelledby="machines" data-od-search>
        <h2 id="machines" className="od-c5">All {counts.machines} machines</h2>
        <div className="od-c6 od-end">
          <p className="od-read">For {counts.chosen} of these, I picked a drawing from rounds of five. Another {counts.concepts} are concepts with one drawing each. The other {counts.machines - counts.chosen - counts.concepts} are early designs, or ones where I haven’t picked a final drawing yet.</p>
          <div className="od-find" data-od-field hidden>
            <label className="od-dim" htmlFor="od-find">Search by name, category or what it does</label>
            <input id="od-find" className="od-search" type="search" placeholder="Reverb" autoComplete="off" />
            <p className="od-dim od-search__count" role="status" />
          </div>
        </div>
        <MachineList machines={machines} />
      </Row>

      <section aria-labelledby="drawings">
        <Intro id="drawings" title={`All ${counts.drawings} drawings`}>
          <p>These are all the drawings from all {counts.passes} rounds. Each line of five is one round, and the {counts.picked} in orange are my picks. Open a machine to see its drawings larger, with my reasons.</p>
          <p>The {counts.concepts} concepts aren’t here, because they had one drawing each instead of a round of five.</p>
        </Intro>
        <AllRounds machines={machines} />
      </section>

      <Row as="section" tall aria-labelledby="results">
        <h2 id="results" className="od-c5">Results</h2>
        <div className="od-c6 od-end">
          <p className="od-read">Partway through, I changed the instructions for the AI. Each drawing now starts from how the machine makes its sound, not from a visual style. After that, I picked a drawing in the first round much more often.</p>
          <table className="od-results">
            <thead><tr><td /><th scope="col">Before</th><th scope="col">After</th></tr></thead>
            <tbody>
              <tr><th scope="row">First rounds with a pick</th><td>12 of 27</td><td>12 of 14</td></tr>
              <tr><th scope="row">Drawings of orbits or star charts</th><td>27 of 150</td><td>0 of 85</td></tr>
            </tbody>
          </table>
          <p className="od-read">An AI reviewer also ranks each set of five. Its first choice matched mine 9 times out of 24, so I still pick every drawing myself. <Link to="/projects/operator-design/">Read the case study</Link></p>
        </div>
      </Row>

      <section aria-labelledby="api">
        <Intro id="api" title="API">
          <p>All of this is also available as data, so you can use it in your own website or tool, or point an AI agent at it. It’s free to read, and you don’t need an account or a key.</p>
          <p>It’s a set of files, not a running server. They’re rebuilt each time I change the project. The API doesn’t draw new screens. For that, run the <a href="https://github.com/thoughtgrain/operator-design/tree/main/mcp">MCP server</a> on your own computer with an AI agent.</p>
        </Intro>
        <Row>
          <h3 className="od-c5">Files</h3>
          <div className="od-c6 od-end">
            <p>Every address starts with <strong className="od-url">{API}</strong></p>
            <table className="od-files">
              <thead><tr><th scope="col">File</th><th scope="col">What’s in it</th></tr></thead>
              <tbody>
                {API_FILES.map(([file, text]) => <tr key={file}><th scope="row"><a href={API + file}>{file.split('/').map((part, i) => <Fragment key={part}>{i > 0 && <>/<wbr /></>}{part}</Fragment>)}</a></th><td>{text}</td></tr>)}
              </tbody>
            </table>
          </div>
        </Row>
        <Row>
          <h3 className="od-c5">For AI agents</h3>
          <div className="od-c6 od-end">
            <p>Give your agent <a href={`${API.replace('v1/', '')}llms.txt`}>llms.txt</a>. It explains how to find a screen, how to draw a new one by the same rules, and when to stop and ask you.</p>
          </div>
        </Row>
        <Row className="od-row--last">
          <h3 className="od-c5">Example</h3>
          <div className="od-c6 od-end">
            <p>This JavaScript gets every drum machine, then the address of the first one’s picture. Paths inside the files are relative to the address above, so add it to the front.</p>
            <pre className="od-code" tabIndex="0" aria-label="JavaScript example"><code>{API_EXAMPLE}</code></pre>
            <p><a href="https://github.com/thoughtgrain/operator-design/tree/main/api">Read the full API documentation</a></p>
          </div>
        </Row>
      </section>
    </Page>
  );
}

const day = (at) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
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
  const labels = labelsFor(m);
  const hasEnds = m.controls.some((c) => c.ends);

  return (
    <Page>
      <header>
        <Row className="od-title">
          <h1 className="od-c6">{m.name}</h1>
          <p className="od-c6 od-lead">{m.what}</p>
        </Row>
        <Row>
          <p className="od-c6 od-half"><Link to="/operator-design/">Operator Design</Link></p>
          <p className="od-c3 od-half">{m.kind}</p>
          <p className="od-c3 od-dim">{m.from === 'concept' ? 'Concept, one drawing' : m.rounds.length ? `${m.rounds.length} ${m.rounds.length > 1 ? 'rounds' : 'round'} of five drawings` : 'Early design'}</p>
        </Row>
        <div className={`od-hero ${labels.length ? 'od-hero--inside' : ''}`}>
          <Drawing file={m.art} eager alt={`The ${m.name} drawing`} />
          <Labels items={labels} side="bottom" />
        </div>
      </header>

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

      {m.rounds.length > 0 && (
        <section aria-labelledby="rounds">
          <Intro id="rounds" title="Rounds of drawings">
            <p>Each round is five ideas for the same sound. {m.rounds.some((r) => r.picked) ? 'The one I picked is in orange.' : 'I haven’t picked one yet.'}</p>
          </Intro>
          {m.rounds.map((r) => (
            <div key={r.round}>
              <Row>
                <h3 className="od-c5">Round {r.round}</h3>
                <div className="od-c6 od-end">
                  <p className="od-dim">{day(r.at)}. {r.picked === null ? 'I haven’t decided yet.' : r.picked ? `Picked drawing ${r.picked}.` : 'Rejected all five.'}</p>
                  {r.reason && <p className="od-read">{mine(r.reason)}</p>}
                </div>
              </Row>
              <Round machine={m} round={r} names={NAMES[`${id}-${r.round}`]} />
            </div>
          ))}
          {m.rounds.some((r) => r.picked !== null) && <Row><p className="od-c12"><Link to={`/projects/operator-design-demo/${id}/`}>See every step for {m.name}</Link></p></Row>}
        </section>
      )}

      <Row as="nav" aria-label="More machines">
        <Link className="od-c6 od-half" to={`/operator-design/${previous.id}/`}>Previous, {previous.name}</Link>
        <Link className="od-c6 od-half od-right" to={`/operator-design/${next.id}/`}>Next, {next.name}</Link>
      </Row>
    </Page>
  );
}
