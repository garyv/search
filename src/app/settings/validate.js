// Validate - Says why a value can't be used, for the settings fields and uploads alike.
//
// Each check returns '' for a usable value, or a reason that reads after "Not saved: " or
// "Skipped title: ". What each setting may be is its rule, in page/settings.js.
/** @import { RuledSetting } from '@/page/types/settings.types.ts' */
import { cssBackground, settingRules } from '@/page/settings.js';

/**
 * checks a setting's value against its rule
 * @param {string} key
 * @param {unknown} value
 */
export function checkSetting(key, value) {
  if (!Object.hasOwn(settingRules, key)) return 'not a setting';
  const rule = settingRules[/** @type {RuledSetting} */ (key)];
  const text = typeof value === 'string';
  switch (rule.kind) {
    case 'text':
      return text && value ? '' : 'not text';
    case 'color':
      return text && /^#[0-9a-f]{6}$/i.test(value) ? '' : 'not a color like #3969ca';
    case 'font':
      if (!text) return 'not text';
      if (/\d/.test(value))
        return CSS.supports('font', value) ? '' : 'a whole font needs a size and a family, like bold 1em Georgia';
      return CSS.supports('font-family', value) ? '' : 'not a font family, like Georgia, serif';
    case 'background':
      return text && CSS.supports('background', cssBackground(value)) ? '' : 'not an image URL or a CSS background';
    case 'choice':
      return text && rule.choices.includes(value)
        ? ''
        : `not ${rule.choices.slice(0, -1).join(', ')} or ${rule.choices.at(-1)}`;
    case 'switch':
      return typeof value === 'boolean' ? '' : 'not true or false';
    case 'count':
      return Number.isInteger(value) && Number(value) >= rule.min && Number(value) <= rule.max
        ? ''
        : `not a whole number from ${rule.min} to ${rule.max}`;
  }
}

/**
 * tidies an engine's name or the title as it's saved: trimmed, with spaces collapsed
 * @type {(name: string) => string}
 */
export const tidyName = (name) => name.trim().replace(/\s+/g, ' ');

/** @type {(name: string, taken: Set<string>) => string} */
export const nameError = (name, taken) =>
  !name ? 'give it a name' : taken.has(name) ? 'that name is already used' : '';

/** @type {(url: string) => string} */
export const urlError = (url) =>
  !/^https?:\/\//i.test(url)
    ? 'the URL must start with http:// or https://'
    : !url.includes('%s')
      ? 'the URL needs %s where the search goes'
      : '';
