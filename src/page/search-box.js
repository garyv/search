// Search box - Searches with the chosen engine.
//
// It's a textarea so long searches wrap, but Enter searches rather than starting a new line.
// It all works before the app loads; the app adds suggestions.
import { $ } from './dom.js';
import { state } from './settings.js';

export const searchForm = /** @type {HTMLFormElement} */ ($('#search'));
export const searchBox = /** @type {HTMLTextAreaElement} */ ($('textarea'));
export const searchButton = $('#go');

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
  searchButton.click();
};

$('#clear').onclick = () => {
  searchBox.value = '';
  searchBox.focus();
};
