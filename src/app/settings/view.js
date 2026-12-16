// Settings view - Everything about the page that can be changed, on one scrolling page.
//
// Opened from the gear in the open options, and built the first time. The title is edited in
// place, the search bar stays under it and still works, and everything else goes below. Back
// leaves it.
//
// Fields apply as they change, whenever the value can be used. Until it can, the page keeps
// the last value that could, and once the field is changed and loses focus it says why. Emptying
// a field puts back the default.
/** @import { RuledSetting, Settings } from '@/page/types/settings.types.ts' */
/** @import { FieldKey, KeysOf, ShowIf } from './types/view.types.ts' */
import { $ } from '@/page/dom.js';
import { defaults, settingRules, state } from '@/page/settings.js';
import { fitTitle } from '@/page/title.js';
import { change, commit, onChange } from '@/app/state.js';
import { hex } from './colors.js';
import { addEngine, buildEngines, resetEngines } from './engines-editor.js';
import { downloadSettings, uploadSettings } from './file.js';
import { exitRow, settingsForm, titleTools } from './markup.tsx';
import css from './settings.css?raw';
import { editTitle } from './title-editor.js';
import { checkSetting } from './validate.js';

/**
 * @param {RuledSetting} key
 * @returns {key is FieldKey}
 */
const hasField = (key) => ['color', 'font', 'background'].includes(settingRules[key].kind);
const fieldKeys = /** @type {RuledSetting[]} */ (Object.keys(settingRules)).filter(hasField);
/** the page color a background is put on when there's none yet: the suggested backgrounds all assume a dark page */
const darkPage = '#1c1c1c';
let built = false;

/** @type {(key: string) => HTMLInputElement} */
const field = (key) => /** @type {HTMLInputElement} */ ($(`#s-${key}`));
const layouts = () => /** @type {HTMLInputElement[]} */ ($.all('[name=s-layout]'));
/** @type {KeysOf} */
const keysOf = (reset) => /** @type {(keyof Settings)[]} */ ((reset.dataset.keys ?? '').split(' '));

export function openSettings() {
  if (!built) build();
  document.body.classList.add('customizing');
  clearErrors(); // edits that couldn't be saved last time are dropped
  buildEngines();
  refresh();
  history.pushState({ customizing: true }, '');
  scrollTo(0, 0);
  fitTitle();
  $('#exit').focus();
}

function leave() {
  if (!$.is('customizing')) return;
  if ($.is('editing')) $('#edit > span').blur(); // keeps the title being edited
  document.body.classList.remove('customizing');
  fitTitle();
}

function build() {
  built = true;
  document.head.append($.make('style', { textContent: css }));
  document.body.insertAdjacentHTML('afterbegin', exitRow);
  $('h1').insertAdjacentHTML('beforeend', titleTools);
  $('#suggestions').insertAdjacentHTML('afterend', settingsForm(state.stored));

  addEventListener('popstate', leave);
  onChange(refresh);
  $('#exit').onclick = () => (history.state?.customizing ? history.back() : leave());
  $('#pencil').onclick = editTitle;
  $('#title-reset').onclick = () => change('title', null);

  for (const key of fieldKeys) {
    const input = field(key);
    input.oninput = () => {
      const value = input.value.trim();
      const error = value && checkSetting(key, value);
      showError(key, error);
      if (error) return;
      if (key === 'background' && value && !state.settings.pageColor) state.settings.pageColor = darkPage;
      change(key, value);
    };
    input.onchange = () => showError(key, input.validationMessage);
  }
  for (const radio of layouts())
    radio.onchange = () => change('layout', /** @type {Settings['layout']} */ (radio.value));
  field('suggestions').onchange = () => change('suggestions', field('suggestions').checked);
  field('count').oninput = () => change('suggestionCount', Number(field('count').value));
  for (const reset of $.all('.reset'))
    reset.onclick = () => {
      for (const key of keysOf(reset)) {
        delete state.settings[key];
        if (/** @type {string[]} */ (fieldKeys).includes(key)) showError(key, '');
      }
      commit();
    };

  $('#s-engines-reset').onclick = resetEngines;
  $('#s-add').onclick = addEngine;
  $('#s-download').onclick = downloadSettings;
  $('#s-upload').onclick = () => field('file').click();
  field('file').onchange = async () => {
    const file = field('file').files?.[0];
    field('file').value = '';
    if (!file) return;
    const skipped = await uploadSettings(file);
    if (!skipped) return report('', ["That isn't a Settings File, so nothing changed."]);
    clearErrors();
    buildEngines();
    refresh();
    report(skipped.length ? 'Uploaded, except:' : 'Uploaded.', skipped);
  };
}

// only a form reset forgets which fields were changed. It empties them too, so callers refresh() after.
function clearErrors() {
  /** @type {HTMLFormElement} */ ($('#settings')).reset();
  for (const key of fieldKeys) showError(key, '');
}

/**
 * says why a field's value can't be saved, once the field is changed and loses focus
 * @param {string} key
 * @param {string} error why the field's value can't be saved, or '' when it can
 */
function showError(key, error) {
  const input = field(key);
  input.setCustomValidity(error);
  const message = input.matches(':user-invalid') ? `Not saved: ${error}` : '';
  const line = document.getElementById(`s-${key}-error`); // color fields have none: they can't be wrong
  if (line) line.textContent = message;
  input.ariaInvalid = message ? 'true' : null;
}

// Shows the settings in the controls, leaving alone a field being typed in or holding something
// that couldn't be saved. A color that isn't set shows the one in use.
function refresh() {
  const { settings } = state;
  const page = getComputedStyle(document.documentElement);
  /** @type {Partial<Record<FieldKey, string>>} */
  const inUse = {
    titleColor: hex(getComputedStyle($('#text')).color, page.backgroundColor),
    pageColor: hex(page.backgroundColor, page.backgroundColor),
    buttonColor: page.getPropertyValue('--accent').trim(),
  };
  for (const key of fieldKeys) {
    const input = field(key);
    if (input !== document.activeElement && input.validity.valid) input.value = settings[key] ?? inUse[key] ?? '';
  }
  for (const radio of layouts()) radio.checked = radio.value === (settings.layout ?? defaults.layout);
  const on = settings.suggestions ?? defaults.suggestions;
  field('suggestions').checked = on;
  field('count').disabled = !on;
  field('count').value = $('#s-count-value').textContent = String(settings.suggestionCount ?? defaults.suggestionCount);

  /** @type {ShowIf} */
  const showIf = (element, shown) => (element.style.visibility = shown ? '' : 'hidden');
  for (const reset of $.all('.reset'))
    showIf(
      reset,
      keysOf(reset).some((key) => key in settings),
    );
  showIf($('#title-reset'), 'title' in settings);
  showIf($('#s-engines-reset'), 'engines' in settings);
}

/**
 * shows how an upload went
 * @param {string} note
 * @param {string[]} problems
 */
function report(note, problems) {
  $('#s-result').replaceChildren(
    ...(note ? [$.make('p', { className: 'note', textContent: note })] : []),
    ...problems.map((problem) => $.make('p', { className: 'error', textContent: problem })),
  );
}
