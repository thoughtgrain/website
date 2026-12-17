/**
 * smith.jsx: the sections the Smith product page is written with.
 *
 * The page itself is content (src/content/projects/06-smith.mdx); these are the
 * shapes it's poured into, so the copy and the screenshots can change without
 * touching code. Everything is static markup: no state, no islands. The class
 * names are keyed to src/css/smith.css.
 *
 * Screenshots are named by path under src/assets/screens/ ("smith/hero"). Each
 * one takes `alt` (what's on the screen, for someone who can't see it) and,
 * where it has one, a caption (why it's worth looking at), so the two never
 * repeat each other.
 */

import { useScreenSrc } from './screens';

function Shot({ src, alt, className = '' }) {
  const url = useScreenSrc(src);
  return <img className={`sm-img ${className}`} src={url} alt={alt} loading="lazy" decoding="async" />;
}

/** The opening: one sentence of offer, one main action, the app underneath. */
export function SmithHero({ kicker, title, lead, primaryLabel, primaryHref, secondaryLabel, secondaryHref, note, shot, alt }) {
  const url = useScreenSrc(shot);
  return (
    <header className="sm-hero">
      <div className="sm-wrap sm-hero__text">
        {kicker && <p className="sm-kicker">{kicker}</p>}
        <h1 className="sm-hero__title">{title}</h1>
        <p className="sm-hero__lead">{lead}</p>
        <div className="sm-actions">
          <a className="sm-btn sm-btn--primary" href={primaryHref} rel="noopener">{primaryLabel}</a>
          {secondaryHref && <a className="sm-btn sm-btn--quiet" href={secondaryHref}>{secondaryLabel}</a>}
        </div>
        {note && <p className="sm-note">{note}</p>}
      </div>
      <div className="sm-wrap sm-wrap--wide">
        {/* The hero image is above the fold, so it loads eagerly. */}
        <img className="sm-img sm-hero__img" src={url} alt={alt} decoding="async" fetchPriority="high" />
      </div>
    </header>
  );
}

/** A row of short, checkable claims under the hero. */
export function SmithFacts({ children }) {
  return <ul className="sm-wrap sm-facts">{children}</ul>;
}

export function SmithFact({ title, text }) {
  return (
    <li className="sm-fact">
      <span className="sm-fact__title">{title}</span>
      <span className="sm-fact__text">{text}</span>
    </li>
  );
}

/**
 * One feature, one idea: a short heading and a sentence or two, then one large
 * screen. Close-ups (SmithDetails) go inside as children, after the screen, so
 * they belong to this section's band and never crowd the next one.
 */
export function SmithFeature({ id, kicker, title, lead, shot, alt, caption, children }) {
  const headingId = `${id}-title`;
  return (
    <section className="sm-feature" id={id} aria-labelledby={headingId}>
      <div className="sm-wrap sm-feature__head">
        {kicker && <p className="sm-kicker">{kicker}</p>}
        <h2 id={headingId} className="sm-feature__title">{title}</h2>
        {lead && <p className="sm-feature__lead">{lead}</p>}
      </div>
      {shot && (
        <figure className="sm-wrap sm-wrap--wide sm-figure">
          <Shot src={shot} alt={alt} />
          {caption && <figcaption className="sm-caption">{caption}</figcaption>}
        </figure>
      )}
      {children}
    </section>
  );
}

/** Close-ups of single controls, two or three across, each with its own line. */
export function SmithDetails({ children }) {
  return <div className="sm-wrap sm-wrap--wide sm-details">{children}</div>;
}

export function SmithDetail({ shot, alt, title, text, span }) {
  return (
    <figure className={`sm-detail${span ? ' sm-detail--span' : ''}`}>
      <div className="sm-detail__frame"><Shot src={shot} alt={alt} /></div>
      <figcaption className="sm-caption"><strong>{title}</strong> {text}</figcaption>
    </figure>
  );
}

/** The smaller things, as a plain grid of names and one line each. */
export function SmithMore({ id, title, children }) {
  const headingId = `${id}-title`;
  return (
    <section className="sm-more" id={id} aria-labelledby={headingId}>
      <div className="sm-wrap">
        <h2 id={headingId} className="sm-section-title">{title}</h2>
        <ul className="sm-more__grid">{children}</ul>
      </div>
    </section>
  );
}

export function SmithMoreItem({ title, text }) {
  return (
    <li className="sm-more__item">
      <span className="sm-more__name">{title}</span>
      <span className="sm-more__text">{text}</span>
    </li>
  );
}

/** Questions people ask before trying it. Native <details>, so no script. */
export function SmithFaq({ id, title, children }) {
  const headingId = `${id}-title`;
  return (
    <section className="sm-faq" id={id} aria-labelledby={headingId}>
      <div className="sm-wrap sm-wrap--narrow">
        <h2 id={headingId} className="sm-section-title">{title}</h2>
        <div className="sm-faq__list">{children}</div>
      </div>
    </section>
  );
}

export function SmithQ({ q, children }) {
  return (
    <details className="sm-q">
      <summary className="sm-q__summary">{q}</summary>
      <div className="sm-q__answer prose">{children}</div>
    </details>
  );
}

/** A short first-person note, set apart from the product copy. */
export function SmithNote({ title, children }) {
  return (
    <aside className="sm-wrap sm-wrap--narrow sm-note-block" aria-label={title}>
      <p className="sm-kicker">{title}</p>
      <div className="sm-note-block__body prose">{children}</div>
    </aside>
  );
}

/** The closing action, repeating the hero's, with the install steps beside it. */
export function SmithCta({ id, title, lead, href, label, children }) {
  const headingId = `${id}-title`;
  return (
    <section className="sm-cta" id={id} aria-labelledby={headingId}>
      <div className="sm-wrap sm-cta__inner">
        <div>
          <h2 id={headingId} className="sm-cta__title">{title}</h2>
          <p className="sm-cta__lead">{lead}</p>
          <a className="sm-btn sm-btn--primary" href={href} rel="noopener">{label}</a>
        </div>
        <div className="sm-cta__steps prose">{children}</div>
      </div>
    </section>
  );
}

export const smithComponents = {
  SmithHero, SmithFacts, SmithFact, SmithFeature, SmithDetails, SmithDetail,
  SmithMore, SmithMoreItem, SmithFaq, SmithQ, SmithNote, SmithCta,
};
