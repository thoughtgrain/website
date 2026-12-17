/**
 * screens.js: app screenshots committed under src/assets/screens/<project>/.
 *
 * Imported the same way the product covers are, so Vite fingerprints each file
 * and a name that doesn't exist fails the build instead of shipping a broken
 * image. Both the plain `Screenshot` figure (mdx.jsx) and the Smith product
 * page (smith.jsx) read from here.
 */

import { useBase } from '../base';

const screens = import.meta.glob('../../assets/screens/**/*.{webp,png,jpg,jpeg}', {
  eager: true,
  import: 'default',
});

/**
 * The URL for `src` ("smith/home", no extension) from the page being rendered.
 *
 * Vite writes imported files as "./assets/…", relative to the site root (the
 * build uses base './'). Pages sit at different depths, so the URL is
 * re-rooted with this page's "../" prefix, as every other link on the site is.
 */
export function useScreenSrc(src) {
  const base = useBase();
  const key = Object.keys(screens).find(
    (p) => p.replace(/^.*assets\/screens\//, '').replace(/\.\w+$/, '') === src,
  );
  if (!key) throw new Error(`No screenshot "${src}" under src/assets/screens/`);
  return base + screens[key].replace(/^\.\//, '');
}
