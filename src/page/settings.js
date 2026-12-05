// Settings - What the person changed from the defaults, and the state the page works from.
//
// Like everything in src/page/, this is inlined into the page as a classic script, without its
// imports and exports, so its top-level names are shared with the scripts after it and with the
// app (build/inline.ts).
//
// Only changed values are kept, as JSON in localStorage under "settings". When the browser
// blocks storage, the page works from the defaults and forgets changes.
/** @import { EngineList, Engines, RuledSetting, SettingRule, Settings, State } from './types/settings.types.ts' */

/**
 * An engine's own name is its web search, without AI results, and its other engines add a word,
 * like "Google Images".
 * @type {EngineList}
 */
export const defaultEngines = [
  ['Google', 'https://www.google.com/search?udm=14&q=%s'],
  ['Google Images', 'https://www.google.com/search?udm=2&q=%s'],
  ['Google AI', 'https://www.google.com/search?udm=50&q=%s'],
  ['DuckDuckGo', 'https://noai.duckduckgo.com/?q=%s'],
  ['DuckDuckGo Images', 'https://duckduckgo.com/?q=%s&ia=images&iax=images'],
  ['DuckDuckGo AI', 'https://duck.ai/chat?q=%s'],
  ['Brave', 'https://search.brave.com/search?q=%s&summary=0'],
  ['Brave Images', 'https://search.brave.com/images?q=%s'],
  ['Brave AI', 'https://search.brave.com/ask?q=%s'],
  ['YouTube', 'https://www.youtube.com/results?search_query=%s'],
];

/** @satisfies {Settings} */
export const defaults = { title: 'Search', layout: 'center', suggestions: true, suggestionCount: 6 };

/** what each setting's value may be, checked when it's typed in or uploaded */
export const settingRules = /** @satisfies {Record<RuledSetting, SettingRule>} */ ({
  title: { kind: 'text' },
  titleColor: { kind: 'color' },
  titleFont: { kind: 'font' },
  bodyFont: { kind: 'font' },
  background: { kind: 'background' },
  pageColor: { kind: 'color' },
  buttonColor: { kind: 'color' },
  layout: { kind: 'choice', choices: ['top', 'center', 'bottom'] },
  suggestions: { kind: 'switch' },
  suggestionCount: { kind: 'count', min: 1, max: 10 },
});

/** @returns {State} */
function loadState() {
  /** @type {Settings} */
  let settings = {};
  let stored = true;
  try {
    const saved = JSON.parse(localStorage.getItem('settings') ?? '{}');
    if (saved?.constructor === Object) settings = saved;
    // before there were settings, the chosen engine was kept on its own
    const search = localStorage.getItem('search');
    if (search !== null) {
      if (search !== defaultEngines[0][0]) settings.search ??= search;
      saveSettings(settings);
      localStorage.removeItem('search');
    }
  } catch (error) {
    stored = !(error instanceof DOMException && error.name === 'SecurityError');
  }
  const engines = enginesFrom(settings);
  const active = settings.search && engines.has(settings.search) ? settings.search : firstSearch(engines);
  return { settings, stored, engines, active };
}

/** @param {Settings} settings */
export function saveSettings(settings) {
  try {
    localStorage.setItem('settings', JSON.stringify(settings));
  } catch {}
}

/**
 * picks the saved engines when every one is usable, otherwise the defaults
 * @param {Settings} settings
 * @returns {Engines}
 */
function enginesFrom({ engines }) {
  const usable =
    Array.isArray(engines) &&
    engines.length > 0 &&
    engines.every(
      (e) => typeof e?.name === 'string' && e.name && typeof e.url === 'string' && /^https?:\/\/.*%s/i.test(e.url),
    );
  return new Map(usable ? engines.map((e) => [e.name, e.url]) : defaultEngines);
}

/** @type {(engines: Engines) => string} */
export const firstSearch = (engines) => [...engines.keys()][0];

/**
 * finds the word an engine's name adds to its site's: "Images" for "Google Images"
 * @type {(name: string) => string}
 */
export const searchLabel = (name) => name.split(' ').slice(1).join(' ');

/**
 * groups engines by their first word, the site, as rows of the options
 * @type {(names: Iterable<string>) => [site: string, engines: string[]][]}
 */
export const byEngine = (names) => [...Map.groupBy(names, (name) => name.split(' ')[0])];

/**
 * turns the background setting into CSS: an image's URL alone becomes the image, centered to
 * cover the page, and anything else is used as it is
 * @type {(value: string) => string}
 */
export const cssBackground = (value) =>
  /^https?:\/\/\S+$/i.test(value) ? `url("${value.replace(/["\\]/g, '\\$&')}") center / cover` : value;

/** the settings, whether they can be kept, the engines, and the name of the chosen one */
export const state = loadState();
