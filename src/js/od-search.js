/**
 * od-search.js: the search field above the Operator Design machine list.
 *
 * Without this the field stays hidden and the list is complete. It matches the
 * text in each item's data-find, and fades what doesn't match, so the list
 * keeps its shape while you type.
 */
import { ready } from './ready.js';

ready(() => {
  const root = document.querySelector('[data-od-search]');
  if (!root) return;
  const field = root.querySelector('[data-od-field]');
  const input = field.querySelector('input');
  const status = field.querySelector('[role="status"]');
  const items = [...root.querySelectorAll('[data-find]')];
  field.hidden = false;

  let wait = 0;
  const find = () => {
    const words = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let hits = 0;
    for (const item of items) {
      const hit = words.every((w) => item.dataset.find.includes(w));
      if (hit) hits += 1;
      item.classList.toggle('is-faded', !hit);
    }
    // Said once typing stops, so a screen reader isn't interrupted at every letter.
    clearTimeout(wait);
    wait = setTimeout(() => { status.textContent = words.length ? `${hits} ${hits === 1 ? 'match' : 'matches'}` : ''; }, 300);
  };
  input.addEventListener('input', find);
  if (input.value) find();
});
