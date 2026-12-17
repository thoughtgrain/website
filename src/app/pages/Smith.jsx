/**
 * Smith.jsx: the Smith product page, /projects/smith/ (`layout: smith`).
 *
 * A product page rather than a case study, so it drops the reader column: the
 * MDX body is made of full-width sections (components/smith.jsx) and sets its
 * own h1 in the hero. The back link and the site chrome stay the same as every
 * other project page.
 */

import Link from '../Link';
import { mdxComponents } from '../components/mdx';

export function SmithLanding({ project }) {
  return (
    <main id="main" className="smith">
      <div className="sm-wrap sm-back">
        <Link className="btn btn--link reader__back" to="/projects/">
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12,19 5,12 12,5" /></svg>
          <span className="reader__back-label">All projects</span>
        </Link>
      </div>
      <project.Body components={mdxComponents} />
    </main>
  );
}
