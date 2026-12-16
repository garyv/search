// Options - The panel under the title for picking which engine runs.
//
// The title opens it, and is then just a heading, so focus moves to the engine in use. The gear
// opens it too, and once it's open, the settings view. Escape or pressing anywhere else fades back
// to the search box. Opening the page as /?engines or /?settings goes straight to that view.
/** @import { Engines } from '@/page/types/settings.types.ts' */
import { $ } from '@/page/dom.js';
import { byEngine, searchLabel, state } from '@/page/settings.js';
import { fitTitle } from '@/page/title.js';
import { editTitle } from './settings/title-editor.js';
import { openSettings } from './settings/view.js';
import { commit, onChange } from './state.js';

const panel = $('#options');
const title = $('#title');
const gear = $('#gear');
/** @type {Engines | undefined} */
let builtFrom;

// A row per site: its web search's engine, then its other engines, like "Images". Names go in
// as text, since they can come from someone else's settings.json.
function show() {
  if (builtFrom !== state.engines) {
    builtFrom = state.engines;
    /** @type {(name: string) => HTMLButtonElement} */
    const button = (name) => $.make('button', { value: name, textContent: searchLabel(name) || name });
    panel.replaceChildren(
      ...byEngine(state.engines.keys()).map(([, names]) => $.make('div', {}, ...names.map(button))),
    );
  }
  for (const button of panel.querySelectorAll('button')) button.ariaPressed = String(button.value === state.active);
}

/** @param {boolean} open */
function showOptions(open) {
  const closing = $.is('options') && !open;
  document.body.classList.toggle('options', open);
  title.ariaExpanded = String(open);
  title.inert = open;
  gear.ariaLabel = gear.title = open ? 'Advanced settings' : 'Change search engine';
  if (closing) fitTitle();
}

/** back to the search box, fading across where the browser can; then runs after, if given */
function closeOptions(after = () => {}) {
  if (!$.is('options')) return;
  const close = () => {
    showOptions(false);
    after();
  };
  if ('startViewTransition' in document) document.startViewTransition(close);
  else close();
}

show();
onChange(show);

/** @param {MouseEvent} event */
panel.onclick = ({ target }) => {
  if (!(target instanceof HTMLButtonElement)) return;
  state.active = target.value;
  commit();
};

function openOptions() {
  showOptions(true);
  $('#options [aria-pressed="true"]').focus();
}

title.onclick = () => {
  if ($.is('customizing')) return editTitle();
  openOptions();
};

gear.onclick = () => {
  if (!$.is('options')) return showOptions(true);
  showOptions(false);
  openSettings();
};

addEventListener('pointerdown', ({ target }) => {
  if (!(target instanceof Element && target.closest('h1, #options'))) closeOptions();
});

addEventListener('keydown', ({ key }) => {
  if (key !== 'Escape' || !$.is('options')) return;
  const within = document.activeElement?.closest('header'); // the title, gear and options
  closeOptions(() => within && title.focus());
});

const shortcut = new URLSearchParams(location.search);
if (shortcut.has('engines')) openOptions();
else if (shortcut.has('settings')) openSettings();
