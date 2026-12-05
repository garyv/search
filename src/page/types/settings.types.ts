// Settings types - The settings someone changed, the engines, and the state the page works from.

/** what the person changed from the defaults; only changed values are kept */
export interface Settings {
  title?: string;
  /** #rrggbb */
  titleColor?: string;
  /** a font family, or a whole font when it has a digit */
  titleFont?: string;
  /** the same, for everything but the title */
  bodyFont?: string;
  /** a CSS background, or an image's URL */
  background?: string;
  /** #rrggbb */
  pageColor?: string;
  /** #rrggbb */
  buttonColor?: string;
  layout?: 'top' | 'center' | 'bottom';
  suggestions?: boolean;
  suggestionCount?: number;
  /** the chosen engine, when it isn't the first */
  search?: string;
  /** the engines, when they aren't the defaults */
  engines?: { name: string; url: string }[];
}

/** the settings checked by their rule; the engines and the chosen one have checks of their own */
export type RuledSetting = Exclude<keyof Settings, 'search' | 'engines'>;

/** what a setting's value may be (app/settings/validate.js) */
export type SettingRule =
  | { kind: 'text' | 'color' | 'font' | 'background' | 'switch' }
  | { kind: 'choice'; choices: string[] }
  | { kind: 'count'; min: number; max: number };

/** engines in order, as [name, url] */
export type EngineList = [name: string, url: string][];

/** engine name to its URL, where %s becomes the query */
export type Engines = Map<string, string>;

/** what the page works from */
export interface State {
  settings: Settings;
  /** whether the browser lets settings be kept */
  stored: boolean;
  engines: Engines;
  /** the chosen engine's name */
  active: string;
}
