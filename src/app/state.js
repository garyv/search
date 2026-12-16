// State - How a change to the settings takes effect.
//
// state itself is made before the first paint, by page/settings.js. A change shows and is
// saved at once, with no Save button, and whatever shows settings listens with onChange.
//
// This is also where older browsers get legacy.js. Every module that needs it imports this one,
// so its top-level await holds them back until it's loaded, in the dev server too. The first
// paint ran without it, so the look is applied again. legacy.js is built as a file of its own, so
// it's imported by its address, which the bundler leaves alone.
/** @import { EngineList, Settings } from '@/page/types/settings.types.ts' */
import { applyLook } from '@/page/look.js';
import { defaultEngines, defaults, firstSearch, saveSettings, state } from '@/page/settings.js';
import { showTitle } from '@/page/title.js';

const legacy = '/legacy.js';
// a browser missing a widely available baseline feature gets the fills for it
if (!Map.groupBy || !CSS.supports('field-sizing', 'content')) {
  await import(/* @vite-ignore */ legacy);
  applyLook();
}

/** @type {Settings} the defaults, which any setting can look itself up in */
const defaultSettings = defaults;

/** @type {Set<() => void>} */
const listeners = new Set();

/** @param {() => void} listener */
export const onChange = (listener) => listeners.add(listener);

/**
 * changes a setting. Null, empty or the default puts back the default, which isn't saved.
 * @type {import('./types/state.types.ts').Change}
 */
export function change(key, value) {
  const isDefault = value === null || value === '' || value === defaultSettings[key];
  if (isDefault) delete state.settings[key];
  else state.settings[key] = value;
  commit();
}

/**
 * replaces the engines, saving them unless they're the defaults
 * @param {EngineList} list
 */
export function setEngines(list) {
  state.engines = new Map(list);
  const same = JSON.stringify(list) === JSON.stringify(defaultEngines);
  change('engines', same ? null : list.map(([name, url]) => ({ name, url })));
}

/** saves and shows the settings once they've changed; a chosen engine that's gone falls back to the first */
export function commit() {
  const first = firstSearch(state.engines);
  if (!state.engines.has(state.active)) state.active = first;
  if (state.active === first) delete state.settings.search;
  else state.settings.search = state.active;
  saveSettings(state.settings);
  applyLook();
  showTitle();
  for (const listener of listeners) listener();
}
