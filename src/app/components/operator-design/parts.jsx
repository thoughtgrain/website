/**
 * parts.jsx: the components of the Operator Design pages.
 *
 * The look is a printed manual: thin rules, columns of plain facts, and line
 * drawings that sit straight on the page. There are no panels, cards or drawn
 * hardware. Everything is static markup; the one script, src/js/od-search.js,
 * filters the machine list.
 *
 * Styles are in src/css/operator-design.css, scoped to `.od`. The parts are
 * shown with their names on /styles/.
 */

import Link from '../../Link';
import { assetUrl } from '../../opxy.js';

const art = (file) => assetUrl(`art/${file}`);

/** A machine's drawing. SVG with no background, so it has no edges. Decorative unless given `alt`. */
export function Drawing({ file, alt = '', eager = false, className = '' }) {
  return (
    <img
      className={`od-drawing ${/\.webp$/.test(file) ? 'od-drawing--picture' : ''} ${className}`.trim()}
      src={art(file)}
      alt={alt}
      width="1920"
      height="800"
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  );
}

/** A row of the 12-column grid, with a rule above it. */
export function Row({ as: Tag = 'div', tall = false, className = '', children, ...rest }) {
  return <Tag className={`od-row ${tall ? 'od-row--tall' : ''} ${className}`.trim()} {...rest}>{children}</Tag>;
}

/** A section's heading on the left and its text on the right. */
export function Intro({ id, title, children }) {
  return (
    <Row tall className="od-row--intro">
      <h2 id={id} className="od-c5">{title}</h2>
      <div className="od-c6 od-end od-read">{children}</div>
    </Row>
  );
}

/** What each control changes: the long form, four columns under a large drawing. */
export function ControlStrip({ controls, highlight }) {
  if (!controls.length) return null;
  return (
    <dl className="od-controls">
      {controls.map((c) => (
        <div key={c.label} className={c.label === highlight ? 'is-marked' : undefined}>
          <dt><span>{c.label}</span><span>{c.value}</span></dt>
          {c.sound && <dd><span className="od-dim">Sound</span> {c.sound}</dd>}
          {c.drawing && <dd><span className="od-dim">Drawing</span> {c.drawing}</dd>}
        </div>
      ))}
    </dl>
  );
}

/** The short form: a table, for a drawing in a cell. */
export function ControlTable({ name, controls }) {
  return (
    <table className="od-table">
      <caption className="visually-hidden">{`${name} controls`}</caption>
      <thead><tr><th scope="col">Control</th><th scope="col">Value</th><th scope="col">Changes</th></tr></thead>
      <tbody>
        {controls.map((c) => <tr key={c.label}><th scope="row">{c.label}</th><td>{c.value}</td><td>{c.sound || c.drawing}</td></tr>)}
      </tbody>
    </table>
  );
}

/** A drawing as wide as the page. What it is comes first, then the drawing, then its controls. */
export function WideDrawing({ machine }) {
  return (
    <article className="od-wide">
      <Row>
        <h3 className="od-c3 od-half"><Link to={`/operator-design/${machine.id}/`}>{machine.name}</Link></h3>
        <span className="od-c3 od-half od-dim">{machine.kind}</span>
        <p className="od-c6">{machine.what}</p>
      </Row>
      <Drawing file={machine.art} className="od-wide__drawing" />
      <Row className="od-row--caption"><ControlStrip controls={machine.controls} /></Row>
    </article>
  );
}

/** Two or three machines side by side, with thin lines between them. */
export function DrawingGrid({ machines }) {
  return (
    <div className="od-cells" style={{ '--n': machines.length }}>
      {machines.map((m) => (
        <article className="od-cell" key={m.id}>
          <div className="od-cell__caption">
            <h3><Link to={`/operator-design/${m.id}/`}>{m.name}</Link></h3>
            <span className="od-dim">{m.kind}</span>
            <p className="od-dim">{m.what}</p>
          </div>
          <Drawing file={m.art} />
          <ControlTable name={m.name} controls={m.controls} />
        </article>
      ))}
    </div>
  );
}

/** One step of a process: its number and name, what happens, then what it looks like. */
export function Step({ number, title, text, children }) {
  return (
    <li className="od-step">
      <Row>
        <h3 className="od-c5"><span className="od-mark">{number}</span> {title}</h3>
        <div className="od-c6 od-end od-read">{text}</div>
      </Row>
      {children}
    </li>
  );
}

/**
 * The five drawings from one round, with the picked one in orange (colored by
 * scripts/operator-library.mjs). `names` says what each one shows.
 */
export function Round({ machine, round, names = [] }) {
  return (
    <ol className="od-cells od-cells--small" style={{ '--n': 5 }}>
      {round.drawings.map((file, i) => {
        const picked = round.picked === i + 1;
        return (
          <li className="od-cell" key={file}>
            <Drawing file={file} alt={names[i] ? '' : `${machine.name}, round ${round.round}, drawing ${i + 1}`} />
            <p><span className={picked ? 'od-mark' : 'od-dim'}>{i + 1}{picked && ', picked'}</span>{names[i] && <><br />{names[i]}</>}</p>
          </li>
        );
      })}
    </ol>
  );
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** What happened over a machine's rounds, in a few words. */
function outcome({ rounds }) {
  const last = rounds[rounds.length - 1];
  const picked = rounds.filter((r) => r.picked).length;
  const result = picked ? `${picked} picked` : last.picked === 0 ? 'none picked' : 'not decided yet';
  return `${plural(rounds.length, 'round')}, ${result}`;
}

/**
 * Every drawing from every round, small, grouped by machine. Each line of five
 * is one round. The drawings have no alt text here: the line above them gives
 * the machine and the result, and its link leads to the larger ones.
 */
export function AllRounds({ machines }) {
  return (
    <ul className="od-rounds">
      {machines.filter((m) => m.rounds.length).map((m) => (
        <li key={m.id}>
          <h3><Link to={`/operator-design/${m.id}/#rounds`}>{m.name}</Link> <span className="od-dim">{outcome(m)}</span></h3>
          <div className="od-rounds__drawings">
            {m.rounds.map((r) => r.drawings.map((file) => <Drawing key={file} file={file} />))}
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * Lines from parts of a drawing to numbers at its right edge, or to names at
 * its bottom edge. Positions are percentages of the drawing.
 */
export function Labels({ items, side = 'right' }) {
  return items.map((l) => (
    <span
      key={l.text}
      className={`od-label od-label--${side} ${l.before ? 'od-label--before' : ''}`.trim()}
      style={{ left: `${l.x}%`, top: `${l.y}%` }}
      aria-hidden="true"
    >
      <b>{l.text}{l.value && <span className="od-label__value">{l.value}</span>}</b>
    </span>
  ));
}

const GROUPS = [
  ['Synths', 'Synth'], ['Effects', 'Effect'], ['Note players', 'Note player'], ['Drums', 'Drum'],
  ['Samplers', 'Sampler'], ['Sequencers', 'Sequencer'], ['Track controls', 'Track control'],
];

/** Every machine by category. The search field appears once its script has loaded. */
export function MachineList({ machines }) {
  const group = ([title, kind]) => {
    const list = machines.filter((m) => m.kind === kind);
    return (
      <div key={kind}>
        <h3 className="od-list__title od-dim">{title}, {list.length}</h3>
        <ul>
          {list.map((m) => (
            <li key={m.id} data-find={`${m.name} ${kind} ${m.what} ${m.controls.map((c) => c.label).join(' ')}`.toLowerCase()}>
              <Link to={`/operator-design/${m.id}/`}>{m.name}</Link>
            </li>
          ))}
        </ul>
      </div>
    );
  };
  return (
    <div className="od-list">
      {GROUPS.slice(0, 3).map(group)}
      <div className="od-list__pair">{GROUPS.slice(3, 5).map(group)}</div>
      <div className="od-list__pair">{GROUPS.slice(5).map(group)}</div>
    </div>
  );
}

/** Who owns what. On every page of the section. */
export function Rights() {
  return (
    <Row as="section" tall aria-labelledby="rights">
      <h2 id="rights" className="od-c12">Copyright and licenses</h2>
      <p className="od-c4">Teenage Engineering owns the OP-XY name, the instrument, its interface and its artwork, and the copyright in them. I don’t work for them, and they haven’t reviewed or endorsed this. It’s a passion project.</p>
      <p className="od-c4">The code, the drawings and the writing here are mine. The code is under the MIT license. The drawings and writing are CC BY 4.0, so you can use them with credit. Neither license covers anything of Teenage Engineering’s.</p>
      <p className="od-c4">Machines run through <a href="https://github.com/etcetc000/open-xy">open-xy</a>, a separate project with its own contributors. No stock artwork is used. The close-up is a render, not a photo of the device.</p>
    </Row>
  );
}
