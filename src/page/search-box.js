// Search box - Searches with the chosen engine, and grows as the text wraps.
//
// It's a textarea so long searches wrap, but Enter searches rather than starting a new line.
// It all works before the app loads; the app adds suggestions.
import { $ } from './dom.js';
import { state } from './settings.js';

export const searchForm = /** @type {HTMLFormElement} */ ($('form'));
export const searchBox = /** @type {HTMLTextAreaElement} */ ($('textarea'));

export function fitSearchBox() {
  searchBox.style.height = 'auto';
  searchBox.style.height = searchBox.scrollHeight + 'px';
}

searchForm.onsubmit = (/** @type {SubmitEvent} */ event) => {
  event.preventDefault();
  const query = searchBox.value.trim().replace(/\s+/g, ' ');
  const url = /** @type {string} */ (state.engines.get(state.active));
  if (query) location.href = url.replace('%s', encodeURIComponent(query));
  else searchBox.focus();
};

searchBox.onkeydown = (/** @type {KeyboardEvent} */ event) => {
  if (event.key !== 'Enter' || event.isComposing) return;
  event.preventDefault();
  searchForm.requestSubmit();
};

searchBox.oninput = fitSearchBox;
addEventListener('resize', fitSearchBox);
addEventListener('pageshow', fitSearchBox); // also when coming back to a search the browser kept

$('#clear').onclick = () => {
  searchBox.value = '';
  fitSearchBox();
  searchBox.focus();
};
