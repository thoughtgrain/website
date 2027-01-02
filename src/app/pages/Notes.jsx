/**
 * Notes.jsx: /notes/ and /notes/archive/
 *
 * /notes/ shows the newest notes with their first sentence and picture. The
 * archive lists every note by title, so it stays quick to scan as the list
 * grows.
 */

import { content } from '../content.js';
import FeedLink from '../components/FeedLink';
import Link from '../Link';
import NoteList from '../components/NoteList';

/** /notes/ shows whole months, newest first, until it has at least this many. */
const MIN_NOTES = 8;

function recentGroups(groups) {
  let shown = 0;
  return groups.filter((g) => {
    if (shown >= MIN_NOTES) return false;
    shown += g.notes.length;
    return true;
  });
}

export default function Notes() {
  return (
    <main id="main">
      <div className="container--narrow section">
        <header className="page-header page-header--left">
          <span className="kicker">Notes</span>
          <h1>Notes</h1>
          <p className="lead">
            Short posts about what I’m working on, newest first.
          </p>
          <FeedLink href="/notes/feed.xml" label="notes" />
        </header>

        <NoteList groups={recentGroups(content.notesGroups)} />

        <p className="notes-archive-line">
          <Link className="btn btn--secondary" to="/notes/archive/">See all {content.notes.length} notes</Link>
        </p>
      </div>
    </main>
  );
}

export function NotesArchive() {
  return (
    <main id="main">
      <div className="container--narrow section">
        <header className="page-header page-header--left">
          <Link className="btn btn--link reader__back" to="/notes/">
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12,19 5,12 12,5" /></svg>
            <span className="reader__back-label">Notes</span>
          </Link>
          <h1>All notes</h1>
          <p className="lead">Every note by title, newest first.</p>
        </header>

        {content.notesGroups.map((group) => (
          <section className="notes-month" key={group.month}>
            <h2 className="notes-month__label">
              {group.month}
              <span>{group.notes.length} {group.notes.length === 1 ? 'note' : 'notes'}</span>
            </h2>
            <ul className="note-list">
              {group.notes.map((n) => (
                <li className="note-row" key={n.slug}>
                  <span className="note-item__date">{n.date}</span>
                  <Link to={`/notes/${n.slug}/`}>{n.title}</Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
