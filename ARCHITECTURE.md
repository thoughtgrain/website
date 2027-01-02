# Architecture

A reference for how this site is actually built. Written for the maintainer (me,
in six months) so a small change doesn't mean re-reading everything.

---

## 1. Philosophy in one paragraph

Content is markdown with frontmatter, in `src/content/`. CSS is hand-written,
token-driven, in three layers. The build is Vite: it scans the content at config
time, generates one HTML entry per route, and prerenders each one to static HTML.
Deploy is GitHub Pages, from a single workflow. If something looks complicated,
it's worth questioning — this project has twice grown machinery it didn't need.

The core rules:

- **One output per route.** `/notes/your-first-note/` is a real file at a real
  path, prerendered to real HTML. No client-side router, no hash URLs, no SPA
  fallback to configure.
- **Content is the source of truth.** `src/content/` and `src/css/` are the site.
  Everything else is a way of turning them into pages, and has been replaced once
  already.
- **One way to do each thing.** The previous build had two paths for deciding
  whether anything had changed, and the bug lived in the gap between them.

Dependencies: Vite and React. That's a deliberate reversal — this was a
zero-dependency project, and the hand-rolled generator that bought grew to 5,665
lines across 42 modules before it was replaced by a config file and some
components.

---

## 2. Repository layout

A Vite multi-page app. The repo root is the Vite root, which is also what gets
uploaded to a Pen: the generated entries at the top level, `.codepen/` beside
them, source under `src/`.

```
website/
  vite.config.js               the entire build — see §3
  package.json
  .codepen/pen.config.json     which CodePen blocks the Pen runs
  index.html                   generated — one per route, see §3.1
  dist/                        build output, gitignored

  src/
    app/
      main.jsx                 mounts one page; imports the CSS in cascade order
      App.jsx                  the shell: nav, drawer, footer
      routes.jsx               route string → page component
      base.js, Link.jsx        depth-prefix handling for relative links
      content.js               import.meta.glob → parsed collections
      enhancers.js             re-exports the js/ progressive enhancers
      entry-server.jsx         the SSR entry the prerender step calls
      lib/
        content-model.js       derive the collections + the route list
        feeds.js               the eleven Atom feeds
        node-loader.js         the same content map, read from disk
      components/              Html, FeedLink, NoteList, TagFilter
                               mdx.jsx — the components content may use
      pages/                   one component per page type

    content/                   the site: .mdx entries + JSON config
    css/                       tokens.css, kit.css, site.css
    js/                        progressive enhancers
    assets/                    product images
    feed-style.xml             XSLT that renders a feed as a readable page
    layouts/                   the OLD templates — reference only, except
                               styles.html, which /styles/ still renders

  public/opxy/                 OP-XY's screen sheets and clips, copied as they are
                               (built by scripts/opxy-assets.mjs)
    art/                       the line drawings on /operator-design/
                               (built by scripts/operator-library.mjs, which
                               reads src/opxy/machine-copy.txt for the text)

  .github/workflows/pages.yml  npm ci && npm run build → Pages
```

Generated at build time and gitignored: `index.html`, one directory per route
at the root, `.generated-routes.json`, `.ssr/`, `dist/`.

---

## 3. The build pipeline

One command, `vite build`, doing five things — because a bare `vite build` is
all CodePen runs. Vite 8's Environment API is what makes that possible.

All of it lives in `vite.config.js`.

### 3.1 Config time — content and entries

Runs in Node, before any bundling. `readdirSync` reads every `.mdx` and `.json`
under `src/content/`, `buildContent` derives the collections, and `routesFor`
produces the route list. Then one HTML entry is written per route, at the path
it will be served from, and handed to `rolldownOptions.input`.

Fifty entries at the root is also what CodePen's own entry discovery expects —
its config is a recursive glob for `.html`. There is no single-page shell and
no router: the filesystem resolves which page you asked for, and each entry
carries `data-route` to tell the app which one it is.

The module script's `src` is **relative** to each entry's depth — `./` at the
root, `../../../` three levels down. A root-absolute path works under a plain
`vite build` and not under CodePen's, which doesn't map `/` to the Vite root.
That one mismatch produced fifty identical `Failed to resolve /app/main.jsx`
errors.

Entry generation writes directories at the repo root, so it refuses any route
whose first segment collides with a project directory, and removes only what it
recorded creating. That guard caught a real collision on its first run.

### 3.2 The two environments

```js
environments: {
  client: { build: { outDir: 'dist', rolldownOptions: { input } } },
  ssr:    { build: { ssr: 'src/app/entry-server.jsx', outDir: '.ssr' } },
}
```

`builder.buildApp` sequences them: SSR first, then the client, then the
prerender. Defining `builder` at all is what makes a plain `vite build` build
both.

### 3.3 Prerender

With the SSR bundle built and the client HTML on disk, `prerender()` walks the
routes, calls `renderToString` for each, and injects the markup into that
route's shell. The words end up in the HTML: the site works with JS disabled,
crawlers and link previews see real content, and the output is genuinely
static — fifty files you can drop on any host, with no rewrite rules.

### 3.4 The feeds

A Vite plugin emits twenty-two feeds at build time from the same content model
the pages render: each of the eleven sections as Atom (`feed.xml`) and as JSON
Feed 1.1 (`feed.json`).

Both serialisers share `orderEntries`, so the two formats can't drift into
listing different items or a different order.

The Atom feeds carry an XSLT stylesheet so a browser renders them as a readable
page. It lives at `src/feed-style.xml` — `.xml` rather than `.xsl` because
CodePen won't accept that extension, and the extension is irrelevant to how
browsers resolve it. The plugin emits a copy beside every `feed.xml` rather than
one shared copy, because the `<link>` and `<a href>` the transform produces
resolve against the *feed's* URL, not the stylesheet's, so the paths inside have
to match the depth of the feed that used it.

Two things about it are worth knowing. A browser applies it only when the feed
is served as `text/xml` or `application/xml`; `application/atom+xml` is ignored.
And JSON Feed has no equivalent — JSON cannot carry a stylesheet, so those feeds
render raw whatever we do.

That's why `node-loader.js` exists. The browser fills the content map with
`import.meta.glob`; the build fills the same shape with `readdirSync`, because
inside the config there's no module graph to glob. Both hand it to the same
`buildContent`, which is what stops the feeds and the pages describing different
sites.

### 3.5 One content model, two loaders

`src/app/lib/content-model.js` takes a `{ path: module }` map and returns the
collections and the route list. It does no I/O at all — no `fs`, no Node
builtins, nothing that assumes where it's running. That's what lets the same
module serve both loaders.

Each value is a compiled MDX module: `{ frontmatter, default }`, the parsed
YAML and a React component for the body. The model never touches the body —
there is no HTML string in the middle any more, so nothing here can transform,
split or re-parse it. It only derives from metadata.

Both loaders parse frontmatter with the **same** YAML engine. The browser gets
it from `remark-mdx-frontmatter`; `node-loader.js` calls `yaml` directly. The
previous arrangement had two hand-written parsers that agreed on most fields
and disagreed on types, which is the kind of drift that only surfaces in
production.

---

## 4. Content model

### 4.1 Frontmatter

Every `.mdx` file opens with YAML between two `---` lines. The parser handles strings, numbers, booleans, and arrays of objects (for `toc:`). Common fields:

| Field | Used by | Notes |
|-------|---------|-------|
| `slug` | All | URL segment. Required. |
| `title` | All | Display title. |
| `summary` | Most | One-sentence dek under the title. |
| `date` | Articles, notes | Human date like `01 January 2026`. |
| `read` | Articles | Reading time, e.g. `5 min`. |
| `kind` | Articles | `Essay`, `Study`, or `Build series`. Routes the page. |
| `tag1`, `tag2`, `tag3` | Articles, projects | Up to three tags. Used in indexes + filters. |
| `toc` | Articles | Array of `{id, label}` for the in-page TOC. |
| `series` | Articles | Series label (any string). Triggers series UI. |
| `seriesPart` | Articles | Order within the series (number). |
| `category` | Projects | One of `Code`, `Design`, `Accessibility`, `Hardware`, `Experiments`. |
| `app` | Projects | `true` also lists the project at `/apps/`. |
| `status` | Projects | `In progress` / `Ongoing` / `Maintained` / `Shipped` / `Paused`. |
| `month` | Notes | Used to group notes in the index. |
| `context` | Notes | Italic kicker beneath the body. |
| `image` | Notes | URL for an image note. |
| `imageAlt` | Notes | Required when `image` is set. |
| `caption` | Notes | Optional caption beneath the image. |

### 4.2 MDX components

Five components are available in content bodies. They're real React components
in `src/app/components/mdx.jsx`, passed to every body as its `components` prop.

- `<Dropcap text="…" />` — display-typeface initial on the opening paragraph.
- `<Pullquote text="…" cite="…" />` — bordered quote with attribution.
- `<PullquoteNoCite text="…" />` — same, no attribution.
- `<MarginaliaPin text="…" rotate="…" />` — note in the left gutter on wide viewports.
- `<Footnote id="…" />` — superscript reference.

To add one: export it from `mdx.jsx` and add it to `mdxComponents`. MDX throws
at render for any tag it can't resolve — `_missingMdxReference("Name", true)` —
so a typo in content fails loudly rather than silently rendering as text.

`text` arrives as a string and React escapes it. The old `{{prop}}` templates
interpolated raw, so a quote could contain `<em>`; none did, and markdown
inside the tag is the better way to do it now.

### 4.3 Notes can be text or image

A note can have one picture. Set `image:` to a file under `src/assets/screens/` without its extension (`"loopsie/pads"`), plus `imageAlt:`, `imageWidth:`, `imageHeight:` and, if it helps, `caption:`. The list shows the picture under the note's first sentence, and the note's own page adds the description and the caption. `/notes/` shows the newest months, and `/notes/archive/` lists every note by title.

Notes are sorted by `date` and `month`, newest first, so a new one goes in with the next free number and lands at the top. Two notes on the same day are ordered by filename, higher number first.

---

## 5. Article kinds and routing

`kind:` in article frontmatter drives where the page lives.

| `kind:` | Route | Index |
|---------|-------|-------|
| `Essay` (default) | `/essays/<slug>/` | `/essays/` |
| `Study` | `/studies/<slug>/` | `/studies/` |
| `Build series` | `/build/<slug>/` | linked from `/colophon/` |

Build-series posts also carry `series: "Building this site"` and `seriesPart: 1..5`, which triggers the series UI. They use the same article layout (`article.html`) and the same `buildWritingReader` function — only the directory and the back-link change.

---

## 6. Pages and routing

`app/routes.jsx` maps a route string to a component. Pure dispatch, no router
library — every page is a real file that knows its own route, so there is no
history to manage, no links to intercept and no fallback to configure. Patterns
are tried in order, so a fixed second segment has to come before the pattern that
would swallow it as a slug: `/essays/tag/x/` before `/essays/:slug/`.

An unmatched route throws rather than rendering blank, because the only way to
get one is for `routesFor()` and this table to have drifted.

The old hand-rolled `{{var}}` / `{{#each}}` / `{{#if}}` template engine is gone;
React does that job. The one place its output survives is `/styles/`, which still
renders `src/layouts/styles.html` as raw HTML — 369 lines of static specimen with
`{{basePath}}` as its only variable, so converting it to JSX would have been
transcription risk for no gain.

---

## 7. Markdown and MDX

Bodies are compiled by `@mdx-js/rollup`, so content gets CommonMark plus JSX:
ordered lists, nested lists, tables and images all work, which the previous
hand-written parser didn't support.

That parser is gone, and with it a bug worth recording. It emitted inline code
without escaping `<`, so a span like `` `/essays/<slug>/` `` put a real
`<slug>` element into the DOM and the reader saw `/essays//`. Seven such ghost
elements existed on one essay page alone. MDX escapes correctly.

Four plugins make it work, and all four are load-bearing:

- `remark-frontmatter` — recognises the `---` block as frontmatter rather than
  a thematic break.
- `remark-mdx-frontmatter` — exports it as `frontmatter` rather than leaving
  the slug, title and toc to render as visible body text.
- `remark-gfm` — pipe tables. MDX follows CommonMark, which has none, so
  without it a table renders as a paragraph full of pipes.
- `@vitejs/plugin-react`, after all of them, because by then it's JSX.

---

## 8. CSS architecture

Three files, imported in cascade order by `app/main.jsx` and bundled into one
stylesheet. Every page links the same one — including `/styles/`, so the
specimen is rendered by exactly the CSS that renders the real pages.

### 8.1 `tokens.css` — foundations

- **Palette**, in OKLCH, with semantic aliases (`--bg`, `--fg`, `--accent`, etc).
- **Type scale**, sizes named `--t-h1` through `--t-micro`.
- **Spacing scale**, `--s-1` through `--s-11` in 4/8px steps.
- **Radii**, `--r-1` through `--r-card`.
- **Shadows**, mostly `none` in this design.
- **Motion** (`--ease-out`, `--dur-fast`).
- **Paper grain SVG** in `--paper-noise` and `--paper-flecks`.

Dark mode overrides the same custom properties under `[data-theme="dark"]`.

### 8.2 `kit.css` — components

The reusable patterns: `.btn`, `.tag`, `.kicker`, `.input`, `.essay-card`, `.project-tile`, `.note-item`, `.site-nav`, `.site-footer`, `.subscribe-card`, `.reader`. BEM-ish: `.essay-card__title`, `.note-item__image`. No utility classes.

### 8.3 `site.css` — page-specific

The hero, the page header, sections, the grids, per-page blocks (CV, work history, podcasts grid, music shelf, movie diary), the drawer, the series nav, the build-series list, the code block surface, the paper grain layers (`body::before`, `body::after`), the glass nav.

### 8.4 Code blocks

`--bg-code` is a separate token from `--bg-sunken` (slightly darker warm cream / slightly lighter warm ink). Inline `code` and `pre` both sit on this surface. `pre` gets a hairline border and a 3px `--accent-soft` left rule. No syntax highlighting.

### 8.5 Paper grain

Two fixed full-viewport layers behind everything, `body::before` (broad grain) and `body::after` (sparse darker flecks). Driven by SVG `feTurbulence` + `feComponentTransfer` to threshold the alpha into discrete specks. Opacity is controlled by `--grain-opacity`, written every frame by `texture.js` from smoothed scroll velocity, so the grain dims during scroll and breathes back when motion stops. `prefers-reduced-motion: reduce` hides the layers entirely.

Behind every page's title, a canvas of wood grain takes the place of the flecks. See 9.6.

### 8.6 Glass nav

`.site-nav` is a full-width sticky strip with `backdrop-filter: blur(14px) saturate(140%)` over a 62% translucent `--bg`. Content stays in the 720px column via a `.site-nav__inner` wrapper. A `.site-nav::after` band just below the bar runs its own smaller `backdrop-filter: blur(6px)` with a top-to-bottom mask, so content scrolling under the bar passes through a soft blur ramp instead of a hard line.

---

## 9. JavaScript

Each file is wrapped in an IIFE and bails early if the elements it expects
aren't on the page. `app/enhancers.js` imports them all, and `app/main.jsx`
imports that *after* the first React render, so they enhance markup that already
exists.

That import order is why they call `ready()` from `js/ready.js` rather than
listening for `DOMContentLoaded` directly: by the time a dynamically imported
module runs, that event has long since fired, and a listener registered for it
never runs at all. Every control on the site was silently dead for exactly this
reason until it was caught.

### 9.1 `theme.js`

Reads `dwt-theme` from `localStorage`, sets/removes `data-theme="dark"` on `<html>`. Toggle button is `#theme-toggle`. Applies the theme synchronously before `DOMContentLoaded` to avoid a flash.

### 9.2 `nav.js`

Wires `#menu-open` to open `#site-menu-dialog` (the drawer), marks background siblings `inert`, focuses the dialog heading, traps tab focus, closes on `Esc` or `#menu-close`. Bails if `#menu-open` is missing.

### 9.3 `tag-filter.js`

On any index page with `[data-tags]` items and a `.filter-bar`, filters by tag without a reload.

### 9.4 `texture.js` — paper-grain fade

Samples scroll velocity per event, exponentially smooths it (`SMOOTH_IN`), and writes `--grain-opacity` on `<body>` each animation frame. A `requestAnimationFrame` loop decays the smoothed velocity (`SMOOTH_OUT`) once events stop. The grain dims toward `MIN_OPACITY` during motion and eases back to 1 over a few seconds.

Tunables at the top of the file:

```js
var MIN_OPACITY = 0.3;
var VEL_TO_FADE = 0.3;
var SMOOTH_IN = 0.06;
var SMOOTH_OUT = 0.97;
```

Bails entirely if `prefers-reduced-motion: reduce`.

### 9.5 `accessibility.js`, `floorboards.js`

Reserved placeholders. Kept so the concat order stays stable.

### 9.6 `grain-page.js` and `grain.js` — wood grain behind titles

Every page with an `<h1>` gets it. `grain-page.js` finds the title and the small line above it, then fetches `grain.js`, the drawing itself, separately, so it never holds up the scripts a page needs.

- Every page: the finished pattern. Nothing moves or listens for the pointer.
- `data-grain="play"` on `<main>` (the home page): loose dots draw the lines in just under four seconds, once per visit. After that the lines can be plucked. The visit is remembered in `sessionStorage`. A "Pause lines" button at the top right stops them answering the pointer, and `localStorage` remembers that choice for later visits.

The pattern is generated from the page's `<h1>`, so the same title always gives the same grain. The Operator, Minty and Smith pages set their own `color` on `.grain`, so it matches their accents.

Accessibility: the opening ends inside the five seconds WCAG 2.2.2 allows without a pause button. Under `prefers-reduced-motion` the finished pattern is drawn and never moves. The canvas is `aria-hidden`, fades where it passes behind text, and isn't shown in forced colours, with `prefers-contrast: more`, or in print.

Tunables are at the top of `grain.js`: `END` (length of the opening), `REACH` (how far a line pulls) and `RING` (how soon it settles; higher is sooner).

---

## 10. Nav configuration (`nav.json`)

The single source of truth for what appears in the drawer and the footer. Each item has an `enabled` flag.

```json
{
  "groups": [
    {
      "id": "writing",
      "label": "Writing",
      "items": [
        { "label": "Notes",   "href": "notes/",   "note": "Fragments",     "enabled": true  },
        { "label": "Essays",  "href": "essays/",  "note": "The long ones", "enabled": false }
      ]
    }
  ],
  "footerExtras": [
    { "label": "RSS",   "href": "feed.xml" },
    { "label": "Email", "href": "mailto:{{email}}" }
  ]
}
```

`lib/render/nav.js`'s `renderDrawerNav()` and `renderFooterNav()` walk the groups, filter by `enabled`, and emit HTML containing `{{basePath}}` (which the template engine resolves per-page). A group with zero enabled items is dropped entirely so no orphan headings appear.

Pages still build whether or not they're in the nav — disabling a route only removes it from the menus. Direct URLs continue to work, so deferred pages can be shared as preview links.

The current launch set is **Home, Now, Notes, About, Colophon**. Everything else is `"enabled": false`.

---

## 11. The series concept

Series is a structural relationship between articles — parts of one piece. Distinct from `tags` (topical) and the related-articles block ("you might also like").

Any article can opt into a series:

```yaml
series: "Building this site"
seriesPart: 3
```

Articles sharing a `series:` value are grouped and sorted by `seriesPart`. The article reader for a series article gets two new blocks:

- **Series TOC** at the top of the body — every part listed, current marked with "You are here" and rendered as a non-link.
- **Prev/Next** at the bottom — walks the series linearly, omits prev on first part and next on last.

When an article is in a series, the existing related + read-next blocks are suppressed. The series replaces them.

Build series posts (`kind: "Build series"`) all set `series: "Building this site"`. Future essays can use the same machinery for any multi-part piece.

---

## 12. Deploy

### GitHub Pages

`.github/workflows/pages.yml` runs on push to `main` and `claude/**`:
`npm ci`, then `npm run build`, then uploads `dist/` to Pages. Node 22 — Vite 8
needs 20.19+ or 22.12+.

Every URL in the output is relative, assets included (`base: './'`), so it works
from a domain root, a project-pages subpath or a `file://` URL without change.

### CodePen

Upload `vite.config.js`, `package.json`, `.codepen/pen.config.json` and `src/`
to a Pen created from the React/Vite template — not the whole repo. The
generated entries sit at the top level, which is where the block's recursive
`.html` discovery looks, but they don't need uploading: the config writes them.

`package.json` declares only `devDependencies`. CodePen
installs `devDependencies` into `node_modules` for the build and turns
`dependencies` into an `esm.sh` importmap for the browser — so the MDX packages
`vite.config.js` imports have to be the former, not the latter.

The bundler isn't declared at all: `vite` and `rollup` are the only two packages
that pull `fsevents`, Yarn rewrites that to a `patch:` source, and `patch:` has
no esm.sh URL. The block supplies vite, the React plugin, react and react-dom;
`npm run setup` installs them locally and in CI instead. See
`docs/GETTING_STARTED.md` for the full table.

---

## 13. Common tasks

### 13.1 Add an essay, study or note

Drop a numbered `.mdx` file in the right folder under `src/content/`. Filenames
set the order, which is why they're numbered (notes sort by date, section 4.3). Frontmatter needs at least `slug`,
`title` and `date`; essays and studies also take `kind`, `summary`, `read` and up
to three tags. Run `npm run dev` and it appears — the route is generated from the
content, so nothing else needs touching.

### 13.2 Add a page type

1. Write the component in `app/pages/`.
2. Add its pattern to the table in `app/routes.jsx`.
3. If it needs new routes, add them to `routesFor()` in `app/lib/content-model.js`.

### 13.3 Change a colour or type token

`src/css/tokens.css`. Everything else reads from it.

### 13.4 Flip a nav item on or off

`src/content/nav.json`, the `enabled` flag. Both the drawer and the footer read
from it. The item's page still builds, so a direct URL keeps working.

### 13.5 Add a product image

Save it as `src/assets/products/<slug>.{jpg,png,webp}`. It gets picked up by
glob. There's no scraping any more — the old build fetched `og:image` over the
network on every run, against a cache directory that didn't exist.

---

## 14. Known quirks and lessons

- **Don't detect change with metadata you don't control.** The old build compared
  file size and mtime. On iOS under File Provider Storage, mtimes aren't
  dependable, so an edited note read as unchanged and never re-rendered.
- **An optimisation that can make the build look broken is not worth 45ms.** A
  fingerprint check that skipped the render when nothing had changed produced
  "it builds the first time, then nothing" — twice — for 45ms of a 125ms build.
- **One way to answer a question, not two.** Staleness checking walked the
  entries already in the manifest, so an added or deleted file was invisible to
  it. One code path escaped that by luck; the others didn't.
- **A decision to skip work has to show its evidence.** Every round of debugging
  that build was lost to something it decided silently.
- **The file browser caches.** The symptom that started the last rewrite was a
  page that "wouldn't update". It had updated; Code App was showing a stale copy.
- **CSS grid `1fr` carries an implicit `min-width: min-content`.** An image in a
  grid cell expands it to the image's intrinsic width unless you use
  `minmax(0, 1fr)` and `min-width: 0` on the body cell. This bit the image-note row.
- **Fixed-position noise behind moving content triggers motion sickness.** The
  grain fade in `texture.js` is an accessibility default, with a hard opt-out
  under `prefers-reduced-motion`.
- **GitHub Pages holds the previous version at the edge for a few minutes.** Hard
  refresh and wait before debugging a deploy.

---

## 15. The reading order

If a new person inherits this repo, the order I'd hand them:

1. This file.
2. `docs/GETTING_STARTED.md`.
3. `vite.config.js`, then `app/lib/content-model.js` → `app/routes.jsx` → `app/pages/`.
4. `src/css/tokens.css`, then `kit.css`, then `site.css`.
5. The Build series essays at `/build/building-this-site-N-…/`.

Total reading time: about an hour. After that they should be able to fix anything in here without asking.
