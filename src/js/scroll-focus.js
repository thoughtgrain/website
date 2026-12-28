/* Keyboard access to code blocks that scroll sideways.
 *
 * A block with overflow can only be scrolled from the keyboard if it can take
 * focus, and not every browser makes scrollers focusable by itself. Only blocks
 * that really overflow get a tab stop: putting one on every block would make
 * an article with a dozen snippets a chore to tab through.
 */
import { ready } from './ready.js';

(function () {
  'use strict';

  ready(function () {
    var main = document.getElementById('main');
    if (!main) return;

    function update() {
      Array.prototype.forEach.call(main.querySelectorAll('pre'), function (pre) {
        if (pre.scrollWidth > pre.clientWidth) {
          pre.setAttribute('tabindex', '0');
          // A name needs a role that can carry one. A group isn't a landmark,
          // so it doesn't clutter the landmark list.
          pre.setAttribute('role', 'group');
          pre.setAttribute('aria-label', 'Code, scrolls sideways');
        } else if (pre !== document.activeElement) {
          pre.removeAttribute('tabindex');
          pre.removeAttribute('role');
          pre.removeAttribute('aria-label');
        }
      });
    }

    update();
    // Wider or narrower text column, including when the webfonts arrive.
    window.addEventListener('resize', update);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(update);
    // The interactive figures swap the code they show.
    if (window.MutationObserver) {
      var observer = new MutationObserver(update);
      Array.prototype.forEach.call(main.querySelectorAll('.demo__output'), function (el) {
        observer.observe(el, { childList: true, characterData: true, subtree: true });
      });
    }
  });
})();
