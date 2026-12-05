// Settings view types - What the settings view's helpers take and return.
import type { settingRules } from '@/page/settings.js';
import type { RuledSetting, Settings } from '@/page/types/settings.types.ts';

/** the settings with a text or color field: the colors, fonts and background */
export type FieldKey = {
  [K in RuledSetting]: (typeof settingRules)[K]['kind'] extends 'color' | 'font' | 'background' ? K : never;
}[RuledSetting];

/** the settings a reset button puts back */
export type KeysOf = (reset: HTMLElement) => (keyof Settings)[];

/** shows an element, or hides it while it still takes its room */
export type ShowIf = (element: HTMLElement, shown: boolean) => void;
