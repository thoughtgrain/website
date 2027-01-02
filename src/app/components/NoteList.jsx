/**
 * NoteList.jsx: the month-grouped notes list.
 *
 * Shared by /notes/ and the homepage, which is why it isn't inside either. A
 * note with an `image:` shows it under its first sentence. The image is
 * decorative here, because the sentence is already the link's text. The note's
 * own page has the full description and the caption.
 */

import Link from '../Link';
import { NoteImage } from './NoteImage';

export function NoteItem({ note }) {
  return (
    <li className="note-item">
      <span className="note-item__date">{note.date}</span>
      <div>
        <Link to={`/notes/${note.slug}/`} className="note-item__link">
          <p className="note-item__body">{note.lede}</p>
          {note.image && <NoteImage note={note} className="note-item__image" />}
        </Link>
        {note.context && <div className="note-item__context">{note.context}</div>}
      </div>
    </li>
  );
}

export default function NoteList({ groups }) {
  return groups.map((group) => (
    <section className="notes-month" key={group.month}>
      <h2 className="notes-month__label">{group.month}</h2>
      <ul className="note-list">
        {group.notes.map((n) => <NoteItem note={n} key={n.slug} />)}
      </ul>
    </section>
  ));
}
