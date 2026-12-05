// Suggest - Picks suggestions for what's typed from lists that are most popular first.
//
// The suggestion lists are built with the same toNormal() (tools/suggestion-lists.ts), so typing
// and list entries compare equal when they differ only in case, accents or spacing.
//
//   entry     - [normal, shown]: a list item with its normal form for matching
//   list file - suggest/<two characters>.txt, every entry starting with those characters

/** @import { ListFile, Suggest, TidyQuery, ToEntries, ToNormal } from './types/suggest.types.ts' */

/**
 * puts text in its normal form for matching: lowercase, accents removed, spaces collapsed
 * @type {ToNormal}
 */
export const toNormal = (text) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');

/**
 * tidies the search box's text as it's matched: no leading spaces, the rest collapsed
 * @type {TidyQuery}
 */
export const tidyQuery = (text) => text.trimStart().replace(/\s+/g, ' ');

/** @type {ToEntries} */
export const toEntries = (list) => list.map((e) => [toNormal(e), e]);

/**
 * names the list file for text in normal form: its first two characters, with anything but a-z and 0-9 as _
 * @type {ListFile}
 */
export const listFile = (normal) => normal.slice(0, 2).replace(/[^a-z0-9]/g, '_');

/**
 * Up to `most` suggestions: whole entries that start with the text (trending first), then the
 * text with its last word finished from single words: "cheap flights to lond" offers
 * "cheap flights to london". That waits for two letters of the word, or "grand t" would
 * offer "grand the".
 * @type {Suggest}
 */
export function suggest(text, { trending, entriesFor, most }) {
  const typed = toNormal(text);
  /** @type {Map<string, string>} normal to shown */
  const found = new Map();
  /** @type {(normal: string, shown: string) => boolean} */
  const add = (normal, shown) => !found.has(normal) && found.set(normal, shown).size === most;
  if (!typed) return [];
  for (const list of [trending, entriesFor(typed)])
    for (const [normal, shown] of list)
      if (normal.length > typed.length && normal.startsWith(typed) && add(normal, shown)) return [...found.values()];

  const cut = text.lastIndexOf(' ') + 1;
  const start = text.slice(0, cut);
  const last = toNormal(text.slice(cut));
  if (start && last.length > 1)
    for (const [normal, shown] of entriesFor(last))
      if (
        !normal.includes(' ') &&
        normal.length > last.length &&
        normal.startsWith(last) &&
        add(toNormal(start) + normal, start + shown)
      )
        break;
  return [...found.values()];
}
