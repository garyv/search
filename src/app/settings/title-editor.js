// Title editor - Edits the title in place, in the settings view.
//
// The title becomes an editable span drawn exactly like it, so the text doesn't move, as it
// would by a pixel in an <input>. It changes as you type. Enter or clicking away keeps it,
// Escape puts back the old one, and an empty title goes back to the default.
import { $ } from '@/page/dom.js';
import { defaults, state } from '@/page/settings.js';
import { showTitle } from '@/page/title.js';
import { change } from '@/app/state.js';
import { tidyName } from './validate.js';

export function editTitle() {
  if ($.is('editing')) return;
  const before = state.settings.title ?? defaults.title;
  const h1 = $('h1');
  const field = $.make('span', {
    textContent: before,
    spellcheck: false,
    role: 'textbox',
    ariaLabel: 'Title',
    enterKeyHint: 'done',
  });
  field.setAttribute('autocapitalize', 'off');
  try {
    field.contentEditable = 'plaintext-only';
  } catch {
    field.contentEditable = 'true'; // where plaintext-only isn't supported
  }
  const box = $.make('span', { id: 'edit' }, field);
  $('#title').after(box);
  document.body.classList.add('editing');

  const toEnd = () => {
    field.focus();
    getSelection()?.collapse(field, field.childNodes.length);
  };
  toEnd();

  // a click anywhere on the row stays in the field, as it would in an input as wide as the row
  /** @param {MouseEvent} event */
  const stay = (event) => {
    if (event.target === field) return;
    event.preventDefault();
    toEnd();
  };
  h1.addEventListener('mousedown', stay);

  field.oninput = () => {
    // one line of plain text, even when something else is pasted in
    if (field.children.length || /[\n\r\t]/.test(field.textContent)) {
      field.textContent = field.textContent.replace(/\s+/g, ' ');
      toEnd();
    }
    const title = tidyName(field.textContent);
    if (title) change('title', title);
    showTitle(field.textContent);
  };

  field.onkeydown = (event) => {
    if (event.key !== 'Enter' && event.key !== 'Escape') return;
    event.preventDefault();
    if (event.key === 'Escape') field.textContent = before;
    field.blur();
    $('#pencil').focus();
  };

  field.onblur = () => {
    h1.removeEventListener('mousedown', stay);
    box.remove();
    document.body.classList.remove('editing');
    change('title', tidyName(field.textContent));
  };
}
