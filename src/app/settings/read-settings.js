// Read settings - Reads the settings out of a settings.json file's text.
//
// Each value is checked as if it were typed in: anything that can't be used is skipped and
// listed, and unknown keys are ignored. file.js does the downloading and uploading.
/** @import { EngineList, RuledSetting, Settings } from '@/page/types/settings.types.ts' */
import { defaultEngines, defaults, settingRules } from '@/page/settings.js';
import { checkSetting, nameError, tidyName, urlError } from './validate.js';

/**
 * reads a settings file's text
 * @param {string} text
 * @returns {{ settings: Settings, engines: EngineList, search: string, skipped: string[] } | null}
 *   what it holds, with what was skipped, or null when it isn't settings
 */
export function readSettings(text) {
  /** @type {any} */
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (data?.constructor !== Object) return null;

  /** @type {Record<string, unknown>} */
  const settings = {};
  /** @type {string[]} */
  const skipped = [];
  for (const key of /** @type {RuledSetting[]} */ (Object.keys(settingRules))) {
    if (!(key in data)) continue;
    const value = typeof data[key] === 'string' ? data[key].trim() : data[key];
    const error = checkSetting(key, value);
    if (error) skipped.push(`Skipped ${key}: ${error}.`);
    else if (value !== /** @type {Settings} */ (defaults)[key]) settings[key] = value;
  }

  let engines = defaultEngines;
  if ('engines' in data && !Array.isArray(data.engines)) skipped.push('Skipped engines: not a list.');
  else if ('engines' in data) {
    /** @type {EngineList} */
    const kept = [];
    const taken = new Set();
    for (const engine of data.engines) {
      const name = typeof engine?.name === 'string' ? tidyName(engine.name) : '';
      const url = typeof engine?.url === 'string' ? engine.url.trim() : '';
      const error = nameError(name, taken) || urlError(url);
      if (error) {
        skipped.push(`Skipped the search ${JSON.stringify(name)}: ${error}.`);
        continue;
      }
      kept.push([name, url]);
      taken.add(name);
    }
    if (kept.length) engines = kept;
  }

  let search = engines[0][0];
  if (engines.some(([name]) => name === data.search)) search = data.search;
  else if ('search' in data) skipped.push('Skipped search: not one of the searches.');

  return { settings: /** @type {Settings} */ (settings), engines, search, skipped };
}
