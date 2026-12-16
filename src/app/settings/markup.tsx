// Settings markup - The settings view's HTML, added to the page the first time it opens.
//
// Everything put in here is fixed text; values from settings go in later, as text. The JSX
// becomes plain strings of HTML (build/jsx.ts), so it's written as HTML (class, for, <input />),
// and each {…} is put in as it is, unescaped.
//
// - Write cond ? a : '' rather than &&, and end a .map() with .join('').
// - An attribute is always written, even when its value is empty.
// - There are no components or fragments; call a function in {…} instead.
import { defaultEngines, settingRules } from '@/page/settings.js';

const mdn = 'https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/';

export const icons = {
  x: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  ),
  info: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5v.01" />
    </svg>
  ),
  pencil: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 20h4L19 9a2.83 2.83 0 0 0-4-4L4 16z" />
      <path d="m13.5 6.5 4 4" />
    </svg>
  ),
};

const fonts = [
  'Arial, sans-serif',
  'Comic Sans MS, cursive',
  'Courier New, monospace',
  'Georgia, serif',
  'Impact, sans-serif',
  'Palatino, Palatino Linotype, serif',
  'Tahoma, sans-serif',
  'Times New Roman, serif',
  'Trebuchet MS, sans-serif',
  'Verdana, sans-serif',
];

const moreEngines: [name: string, url: string][] = [
  ['Amazon', 'https://www.amazon.com/s?k=%s'],
  ['Archive.org', 'https://archive.org/search?query=%s'],
  ['Bing', 'https://www.bing.com/search?q=-ai+%s'], // -ai leaves out the AI answers
  ['Bing Images', 'https://www.bing.com/images/search?q=%s'],
  ['Bing AI', 'https://www.bing.com/copilotsearch?q=%s'],
  ['ChatGPT', 'https://chatgpt.com/?q=%s'],
  ['Claude', 'https://claude.ai/new?q=%s'],
  ['GitHub', 'https://github.com/search?q=%s'],
  ['Google Maps', 'https://www.google.com/maps/search/%s'],
  ['Google Scholar', 'https://scholar.google.com/scholar?q=%s'],
  ['MDN', 'https://developer.mozilla.org/en-US/search?q=%s'],
  ['Onion', 'https://theonion.com/?s=%s'],
  ['OpenLibrary', 'https://openlibrary.org/search?q=%s'],
  ['PubMed', 'https://pubmed.ncbi.nlm.nih.gov/?term=%s'],
  ['Reddit', 'https://www.reddit.com/search/?q=%s'],
  ['Wikipedia', 'https://en.wikipedia.org/wiki/Special:Search?search=%s'],
  ['Wikipedia Simple', 'https://simple.wikipedia.org/wiki/Special:Search?search=%s'],
  ['WolframAlpha', 'https://www.wolframalpha.com/input?i=%s'],
  ['Yahoo', 'https://search.yahoo.com/search?p=%s'],
  ['Yahoo Images', 'https://images.search.yahoo.com/search/images?p=%s'],
  ['Yahoo AI', 'https://search.yahoo.com/scout/chat?q=%s'],
];

/** the names offered when a search engine is named, with the URL that comes with each: the defaults and more, A to Z */
export const engineSuggestions = [...defaultEngines, ...moreEngines].sort(([a], [b]) => a.localeCompare(b));

/** [what's put in the field, its name] */
const backgrounds = [
  [
    'radial-gradient(ellipse 80% 50% at 25% 0%, oklch(0.55 0.15 165 / 0.8), transparent 70%), radial-gradient(ellipse 70% 45% at 80% 5%, oklch(0.45 0.17 300 / 0.8), transparent 70%), oklch(0.14 0.03 265)',
    'Aurora',
  ],
  [
    'radial-gradient(ellipse 110% 55% at 50% 115%, oklch(0.42 0.12 250), oklch(0.2 0.06 260) 45%, transparent 75%), oklch(0.12 0.01 260)',
    'Black with a glow at the bottom',
  ],
  ['https://cosmic-lens.netlify.app/images/1920/deep-field.avif', 'Deep field'],
  [
    'linear-gradient(in oklab 160deg, oklch(0.2 0.06 250), oklch(0.32 0.08 215) 55%, oklch(0.45 0.09 185))',
    'Deep ocean',
  ],
  [
    'radial-gradient(ellipse 55% 60% at 20% 30%, oklch(0.4 0.18 330 / 0.9), transparent 70%), radial-gradient(ellipse 60% 55% at 80% 70%, oklch(0.4 0.15 250 / 0.9), transparent 70%), radial-gradient(ellipse 40% 40% at 65% 15%, oklch(0.45 0.14 290 / 0.7), transparent 70%), oklch(0.1 0.03 285)',
    'Nebula',
  ],
  ['https://cosmic-lens.netlify.app/images/1920/pillars-of-creation.avif', 'Pillars of Creation'],
  ['radial-gradient(ellipse 80% 60% at 50% -10%, oklch(0.5 0.01 260), transparent 75%), oklch(0.1 0 0)', 'Spotlight'],
];

/** puts back the defaults of the settings in keys, separated by spaces */
const resetButton = (keys: string, what: string) => (
  <button type="button" class="reset" data-keys={keys} aria-label={`Put back the default ${what}`}>
    {icons.x}
  </button>
);

/** where a row says why its value can't be saved, under its control */
const errorLine = (key: string) => <p class="error" id={`s-${key}-error`}></p>;

const info = (property: string, what: string) => (
  <a class="info" href={mdn + property} target="_blank" rel="noopener" title={what} aria-label={`${what} on MDN`}>
    {icons.info}
  </a>
);

/** list is the id of a datalist of suggestions, or empty for none */
const textField = (key: string, placeholder: string, list = '') => (
  <input
    type="text"
    id={`s-${key}`}
    placeholder={placeholder}
    aria-describedby={`s-${key}-error`}
    spellcheck="false"
    autocomplete="off"
    autocapitalize="off"
    list={list}
  />
);

const colorRow = (key: string, name: string) => (
  <div class="row">
    <label for={`s-${key}`}>{name}</label>
    <span class="control">
      <input type="color" id={`s-${key}`} />
    </span>
    {resetButton(key, name.toLowerCase())}
  </div>
);

const fontRow = (key: string, name: string, placeholder: string) => (
  <div class="row text">
    <label for={`s-${key}`}>{name}</label>
    <span class="control">
      {textField(key, placeholder, 's-fonts')}
      {info('font', 'CSS font')}
    </span>
    {resetButton(key, name.toLowerCase())}
    {errorLine(key)}
  </div>
);

export const exitRow = (
  <div class="custom" id="exit-row">
    <button type="button" id="exit">
      Exit settings
    </button>
  </div>
);

/** the pencil and reset that hang off the end of the title */
export const titleTools = (
  <span class="custom" id="tools">
    <button type="button" id="pencil" class="circle" aria-label="Edit the title">
      {icons.pencil}
    </button>
    <button type="button" id="title-reset" class="circle" aria-label="Put back the default title">
      {icons.x}
    </button>
  </span>
);

/** the look of the page, under the search bar */
export const lookSection = (stored: boolean) => (
  <section class="custom" id="look" aria-label="Look">
    {stored ? (
      ''
    ) : (
      <p class="note">Your browser is blocking storage, so these settings will be forgotten when you leave.</p>
    )}
    <datalist id="s-fonts">{fonts.map((font) => <option value={font} />).join('')}</datalist>
    <datalist id="s-backgrounds">
      {backgrounds.map(([value, name]) => <option value={value} label={name} />).join('')}
    </datalist>
    {colorRow('titleColor', 'Title color')}
    {fontRow('titleFont', 'Title font', 'Tahoma, Verdana, sans-serif')}
    {fontRow('bodyFont', 'Body font', 'system-ui, sans-serif')}
    {colorRow('pageColor', 'Page color')}
    <div class="row text">
      <label for="s-background">Background</label>
      <span class="control">
        {textField('background', 'https://…/photo.jpg or a CSS background', 's-backgrounds')}
        {info('background', 'CSS background')}
      </span>
      {resetButton('background', 'background')}
      {errorLine('background')}
    </div>
    <div class="row">
      <span id="s-layout">Layout</span>
      <span class="control" role="radiogroup" aria-labelledby="s-layout">
        {settingRules.layout.choices
          .map((layout) => (
            <label>
              <input type="radio" name="s-layout" value={layout} /> {layout[0].toUpperCase() + layout.slice(1)}
            </label>
          ))
          .join('')}
      </span>
      {resetButton('layout', 'layout')}
    </div>
    {colorRow('buttonColor', 'Button color')}
  </section>
);

/** suggestions, engines and settings.json, after the look */
export const moreSection = (
  <section class="custom" id="more" aria-label="Suggestions and searches">
    <div class="row">
      <label for="s-suggestions">Suggestions</label>
      <span class="control">
        <input type="checkbox" id="s-suggestions" switch />
        <label for="s-count">How many</label>
        <input
          type="range"
          id="s-count"
          min={settingRules.suggestionCount.min}
          max={settingRules.suggestionCount.max}
        />
        <output for="s-count" id="s-count-value"></output>
      </span>
      {resetButton('suggestions suggestionCount', 'suggestions')}
    </div>
    <datalist id="s-engine-names">{engineSuggestions.map(([name]) => <option value={name} />).join('')}</datalist>
    <div id="searches">
      <div class="heading">
        <h2>Search Engines</h2>
        <button type="button" class="pill" id="s-engines-reset">
          Reset {icons.x}
        </button>
      </div>
      <p class="note">In Search URL, %s is replaced by what's typed.</p>
      <div class="engine heads" aria-hidden="true">
        <span>Name</span>
        <span>Search URL</span>
      </div>
      <div id="s-engines"></div>
      <button type="button" class="pill" id="s-add">
        + Add a search engine
      </button>
    </div>
    <div id="files">
      <button type="button" class="pill" id="s-download">
        <span aria-hidden="true">↓</span> Download Settings File
      </button>
      <button type="button" class="pill" id="s-upload">
        <span aria-hidden="true">↑</span> Upload Settings File
      </button>
      <input type="file" id="s-file" accept=".json,application/json" hidden />
      <p class="note">Uploading a file replaces all of these settings.</p>
      <div id="s-result" role="status"></div>
      <p id="about">
        <a href="/about">About Search</a>: who made it, privacy and credits
      </p>
    </div>
  </section>
);

export const settingsForm = (stored: boolean) => (
  <form class="custom" id="settings">
    {lookSection(stored)}
    {moreSection}
  </form>
);
