// Undo clear - Command or Control Z after the clear button puts back what it cleared.
//
// The button empties the box from a script, which browsers leave out of their own undo.
import { searchBox, searchForm } from '@/page/search-box.js';

/** what the clear button took out, until the box changes again */
let cleared = '';

// on its way down to the button, before the button's own click empties the box
searchForm.addEventListener(
  'click',
  ({ target }) => {
    if (target instanceof Element && target.closest('#clear')) cleared = searchBox.value;
  },
  { capture: true },
);
searchBox.addEventListener('input', () => (cleared = ''));

addEventListener('keydown', (event) => {
  const undo = (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'z';
  if (!undo || !cleared || searchBox.value) return;
  const focused = document.activeElement;
  if (focused !== searchBox && focused?.matches('input, textarea, [contenteditable]')) return; // its own undo
  event.preventDefault();
  searchBox.value = cleared;
  searchBox.focus();
  searchBox.setSelectionRange(cleared.length, cleared.length);
  searchBox.dispatchEvent(new Event('input')); // fits the box, suggests, and forgets what was cleared
});
