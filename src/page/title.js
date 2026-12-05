// Title - The big title, which is also the tab's title, and the chosen engine's label.
//
// A long title shrinks to stay on one line: --fit scales it down from its full size. While the
// settings view edits it, #edit stands in for it.
import { $ } from './dom.js';
import { defaults, searchLabel, state } from './settings.js';

/** draws the saved title, or one being typed, and the label, which names an engine other than a web search */
export function showTitle(title = state.settings.title ?? defaults.title) {
  $('#text').textContent = title || ' '; // a space keeps its height
  $('#label').textContent = searchLabel(state.active);
  document.title = title || defaults.title;
  fitTitle();
}

export function fitTitle() {
  if ($.is('options')) return; // it's small then, and this runs again when they close
  const h1 = $('h1');
  h1.style.setProperty('--fit', '1');
  const edit = document.getElementById('edit');
  const text = (edit ?? $('#word')).getBoundingClientRect();
  const row = (edit ?? $('#title')).getBoundingClientRect();
  // the title stays centered, so what hangs off its end, like the gear, takes room from both sides
  const hang = Math.max(
    0,
    ...$.all('h1 button:not(#title)').map((button) => button.getBoundingClientRect().right - row.right),
  );
  const room = h1.clientWidth - (row.width - text.width) - 2 * hang;
  h1.style.setProperty('--fit', String(Math.min(1, room / text.width)));
}

showTitle();
addEventListener('resize', fitTitle);
