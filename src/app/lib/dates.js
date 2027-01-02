/**
 * dates.js: the site's free-form date strings as ISO timestamps.
 *
 * Shared by the feeds and the essay and notes lists, so they can't disagree about
 * which entry is newest.
 */

/**
 * An unparseable date falls back to a FIXED timestamp rather than `new Date()`.
 * The old build used "now" here, which meant five dateless entries got a fresh
 * timestamp on every run, their sort order flipped on millisecond ties, and four
 * feed files showed as modified in literally every commit. A stable fallback
 * makes the build reproducible; the real fix is putting dates in the content.
 */
export const NO_DATE = '1970-01-01T00:00:00.000Z';

/**
 * `yearFrom` fills in the year when the date has none. Notes say "Nov 08" and
 * keep the year in `month: "November 2026"`; Date.parse alone doesn't reject
 * the short form, it quietly dates it 2001.
 */
export function toIsoDate(s, yearFrom) {
  if (!s) return NO_DATE;
  let text = String(s);
  if (!/\b\d{4}\b/.test(text)) {
    const year = String(yearFrom || '').match(/\b\d{4}\b/);
    if (!year) return NO_DATE;
    text = `${text} ${year[0]}`;
  }
  const t = Date.parse(text);
  return isNaN(t) ? NO_DATE : new Date(t).toISOString();
}
