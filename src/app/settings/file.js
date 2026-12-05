// Settings file - settings.json, to keep the settings or move them to another browser.
//
// It holds what's been changed from the defaults, plus a version. Uploading one replaces all
// the settings, as read-settings.js reads them.
import { $ } from '@/page/dom.js';
import { state } from '@/page/settings.js';
import { setEngines } from '@/app/state.js';
import { readSettings } from './read-settings.js';

export function downloadSettings() {
  const json = JSON.stringify({ version: 1, ...state.settings }, null, 2) + '\n';
  const href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  $.make('a', { href, download: 'settings.json' }).click();
  setTimeout(() => URL.revokeObjectURL(href), 60 * 1000);
}

/**
 * replaces the settings with an uploaded file's
 * @param {File} file
 * @returns {Promise<string[] | null>} what was skipped, or null for a file that isn't settings
 */
export async function uploadSettings(file) {
  const read = readSettings(await file.text());
  if (!read) return null;
  state.settings = read.settings;
  state.active = read.search;
  setEngines(read.engines);
  return read.skipped;
}
