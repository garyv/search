// Suggestions - The list under the search bar as you type.
//
// Words and Wikipedia titles come from suggest/ (tools/suggestion-lists.ts, with word data from
// wordfreq, CC BY-SA 4.0), and trending searches from the Worker's /trending.json, each most
// popular first. With suggestions off, none of it is downloaded.
//
// Up and down go through the suggestions and back to what was typed; in the bottom layout the
// list is above the bar, so up goes into it. Escape puts back what was typed and closes the
// list, and clicking a suggestion searches for it.
import { $ } from '@/page/dom.js';
import { fitSearchBox, searchBox, searchForm } from '@/page/search-box.js';
import { defaults, state } from '@/page/settings.js';
import { onChange } from './state.js';
import { toNormal, listFile, suggest, tidyQuery, toEntries } from './suggest.js';

/** @import { Entry } from './types/suggest.types.ts' */

const list = $('#suggestions');
/** @type {Entry[]} */
let popular = [];
/** @type {Entry[]} */
let trending = [];
/** @type {Map<string, Entry[] | null>} list file to its entries, or null while it loads */
const files = new Map();
let requested = false;

let typed = ''; // the arrow keys put suggestions in the box, leaving this as it was
/** @type {string[]} */
let shown = [];
let picked = -1; // the suggestion picked with the arrow keys, or -1
let closed = false; // by Escape, until the next change to the box

const enabled = () => state.settings.suggestions ?? defaults.suggestions;
/** @type {(text: string) => string[]} */
const lines = (text) => (text ? text.split('\n') : []);

/** @param {string} url */
async function download(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.text();
}

function loadLists() {
  if (requested || !enabled()) return;
  requested = true;
  download('suggest/top.txt').then(
    (text) => {
      popular = toEntries(lines(text));
      update();
    },
    (error) => console.warn('No popular suggestions:', String(error)),
  );
  // an answer that isn't JSON, as from a host without the Worker, counts as a failed download
  download('trending.json')
    .then(JSON.parse)
    .then(
      (terms) => {
        trending = toEntries(terms);
        update();
      },
      (error) => console.warn('No trending searches:', String(error)),
    );
}

/**
 * finds the entries for text in normal form: its list file once that's loaded, and the top list until then
 * @param {string} normal
 */
function entriesFor(normal) {
  if (normal.length < 2) return popular;
  const name = `suggest/${listFile(normal)}.txt`;
  if (!files.has(name)) {
    files.set(name, null);
    download(name).then(
      (text) => {
        files.set(name, toEntries(lines(text)));
        update();
      },
      () => files.delete(name), // tries again next time
    );
  }
  return files.get(name) ?? popular;
}

// Shows suggestions for what's in the box, unless one is being picked with the arrow keys or
// they were closed, and none in the settings view. What's typed stays plain, the rest bold.
function update() {
  if (picked >= 0 || closed) return;
  typed = searchBox.value;
  const query = tidyQuery(typed);
  const most = state.settings.suggestionCount ?? defaults.suggestionCount;
  const wanted = enabled() && !$.is('customizing') && document.activeElement === searchBox;
  shown = wanted ? suggest(query, { trending, entriesFor, most }) : [];
  const n = toNormal(query).length;
  list.replaceChildren();
  const page = document.documentElement;
  const height = Math.max(innerHeight, page.scrollHeight);
  list.append(
    ...shown.map((text, i) =>
      $.make(
        'li',
        { id: `suggestion-${i}`, role: 'option' },
        text.slice(0, n),
        $.make('b', { textContent: text.slice(n) }),
      ),
    ),
  );
  // only as many as fit, so the page never scrolls; the bottom layout grows the page instead
  while (list.lastChild && (list.getBoundingClientRect().bottom > innerHeight || page.scrollHeight > height))
    list.lastChild.remove();
  shown.length = list.children.length;
  searchBox.removeAttribute('aria-activedescendant');
}

function clear() {
  shown = [];
  list.replaceChildren();
}

/**
 * puts suggestion i in the box, or what was typed for -1
 * @param {number} i
 */
function pick(i) {
  picked = i;
  for (const li of list.children) li.ariaSelected = String(li.id === `suggestion-${i}`);
  if (i < 0) searchBox.removeAttribute('aria-activedescendant');
  else searchBox.setAttribute('aria-activedescendant', `suggestion-${i}`);
  const value = i < 0 ? typed : shown[i];
  if (searchBox.value === value) return;
  searchBox.value = value;
  fitSearchBox();
}

function startOver() {
  picked = -1;
  closed = false;
  update();
}

// the lists load once the page has, or when suggestions are turned on later
function followSetting() {
  searchBox.ariaAutoComplete = enabled() ? 'list' : null;
  if (document.readyState === 'complete') loadLists();
}

followSetting();
onChange(followSetting);
addEventListener('load', loadLists);

searchBox.addEventListener('input', startOver);
searchBox.addEventListener('focus', startOver);
searchBox.addEventListener('blur', startOver); // which hides them, with the box no longer focused
$('#clear').addEventListener('click', startOver);
searchForm.addEventListener('submit', clear);

searchBox.addEventListener('keydown', (event) => {
  if (!shown.length || event.isComposing) return;
  if (event.key === 'Escape') {
    pick(-1);
    clear();
    closed = true;
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const into = document.documentElement.dataset.layout === 'bottom' ? 'ArrowUp' : 'ArrowDown';
    const stops = shown.length + 1; // the suggestions, and what was typed at -1
    pick(((picked + 1 + (event.key === into ? 1 : -1) + stops) % stops) - 1);
  }
});
/** @param {MouseEvent} event */
list.onmousedown = (event) => event.preventDefault(); // keeps the focus in the box
/** @param {MouseEvent} event */
list.onclick = ({ target }) => {
  const li = target instanceof Element && target.closest('li');
  if (!li) return;
  searchBox.value = shown[[...list.children].indexOf(li)];
  searchForm.requestSubmit();
};
