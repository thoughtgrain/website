/**
 * NoteImage.jsx: a note's picture, named in its frontmatter.
 *
 * `image: "loopsie/pads"` is a file under src/assets/screens/, without its
 * extension, the same as <Screenshot>. A wrong name fails the build. Set
 * imageWidth and imageHeight to the file's size, so the page doesn't move when
 * the picture loads.
 */

import { useScreenSrc } from './screens';

export function NoteImage({ note, alt = '', className }) {
  const url = useScreenSrc(note.image);
  return <img className={className} src={url} alt={alt} width={note.imageWidth} height={note.imageHeight} loading="lazy" decoding="async" />;
}
