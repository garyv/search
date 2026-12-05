// Engines editor - A row per engine, with its name, URL and a delete button.
//
// A row that can't be saved (no name, a name that's taken, a URL without http or %s) keeps its
// last good version among the engines, and says why once one of its fields loses focus. The
// last saved engine can't be deleted.
/** @import { Draft } from './types/engines-editor.types.ts' */
import { $ } from '@/page/dom.js';
import { defaultEngines, state } from '@/page/settings.js';
import { setEngines } from '@/app/state.js';
import { engineSuggestions, icons } from './markup.tsx';
import { nameError, tidyName, urlError } from './validate.js';

/** @type {Draft[]} */
let drafts = [];
let nextId = 0;

/** rebuilds the rows from the engines */
export function buildEngines() {
  drafts = [...state.engines].map(([name, url]) => makeDraft({ name, url }));
  $('#s-engines').replaceChildren(...drafts.map(({ row }) => row));
  saveRows();
}

export function addEngine() {
  const added = makeDraft(null);
  drafts.push(added);
  $('#s-engines').append(added.row);
  saveRows();
  added.name.focus();
}

export function resetEngines() {
  setEngines(defaultEngines);
  buildEngines();
}

/** @param {Draft['saved']} saved */
function makeDraft(saved) {
  const errorId = `s-engine-${nextId++}`;
  /** @type {Draft['touched']} */
  const touched = new Set();
  /** @type {(part: 'name' | 'url', label: string, placeholder: string) => HTMLInputElement} */
  const field = (part, label, placeholder) => {
    const input = $.make('input', {
      type: 'text',
      className: part,
      value: saved?.[part] ?? '',
      placeholder,
      ariaLabel: label,
      spellcheck: false,
      autocomplete: 'off',
    });
    input.setAttribute('aria-describedby', errorId);
    input.setAttribute('autocapitalize', 'off');
    input.oninput = saveRows;
    input.onblur = () => {
      touched.add(part);
      saveRows();
    };
    return input;
  };
  const name = field('name', 'Name', 'Name');
  const url = field('url', 'Search URL', 'https://example.com/search?q=%s');
  name.setAttribute('list', 's-engine-names');
  // picking a suggested name from the list, rather than typing it out, fills in its URL
  name.oninput = (/** @type {Event} */ event) => {
    const typed = /^(insertText|insertFromPaste|delete)/.test(/** @type {InputEvent} */ (event).inputType ?? '');
    const suggestion = engineSuggestions.find(([suggested]) => suggested === name.value);
    if (suggestion && !typed) url.value = suggestion[1];
    saveRows();
  };
  const remove = $.make('button', {
    type: 'button',
    className: 'delete',
    ariaLabel: 'Delete this search',
    innerHTML: icons.x,
  });
  const error = $.make('p', { className: 'error', id: errorId });
  const row = $.make('div', { className: 'engine' }, name, url, remove, error);
  /** @type {Draft} */
  const draft = { saved, touched, row, name, url, remove, error };
  remove.onclick = () => {
    drafts.splice(drafts.indexOf(draft), 1);
    row.remove();
    saveRows();
  };
  return draft;
}

// saves every row that can be saved, and shows why the others can't
function saveRows() {
  const taken = new Set();
  for (const draft of drafts) {
    const name = tidyName(draft.name.value);
    const url = draft.url.value.trim();
    const errors = { name: nameError(name, taken), url: urlError(url) };
    taken.add(name);
    if (!errors.name && !errors.url) {
      if (draft.saved?.name === state.active) state.active = name; // renaming the chosen engine keeps it chosen
      draft.saved = { name, url };
    }
    const shown = /** @type {const} */ (['name', 'url']).find((part) => draft.touched.has(part) && errors[part]);
    draft.error.textContent = shown ? `Not saved: ${errors[shown]}` : '';
    draft.name.ariaInvalid = draft.touched.has('name') && errors.name ? 'true' : null;
    draft.url.ariaInvalid = draft.touched.has('url') && errors.url ? 'true' : null;
  }
  const saved = drafts.filter((draft) => draft.saved);
  for (const draft of drafts) draft.remove.disabled = saved.length === 1 && saved[0] === draft;

  /** @type {Map<string, string>} each row's last good version, the first of any name */
  const kept = new Map();
  for (const { saved } of drafts) if (saved && !kept.has(saved.name)) kept.set(saved.name, saved.url);
  setEngines([...kept]);
}
