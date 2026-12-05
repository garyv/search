// Suggestion lists - Builds the files the page suggests from, one entry per line, most popular first.
//
// The build (build/suggestions.ts) runs this over tools/data/words.txt (export-words.py) and
// tools/data/titles.txt (fetch-titles.sh, then rank-titles.ts), and serves the result under
// suggest/.
//
//   top.txt   - the most common words and most viewed titles, loaded with the page so
//               suggestions start at the first letter
//   ab.txt    - everything starting with those two characters, fetched the first time a word
//               starts that way. All 37 x 37 are written, empty ones too, because on
//               Cloudflare a missing file runs the Worker and counts against its daily limit.
// Relative, not "@/": vite.config.ts loads this file (through build/suggestions.ts) before Vite knows the alias.
import { toNormal, listFile } from '../src/app/suggest.js';
import type { ListSizes } from './types/suggestion-lists.types.ts';

const defaultSizes: ListSizes = { words: 50000, top: 2500 };
const fileChars = 'abcdefghijklmnopqrstuvwxyz0123456789_';

/** file name (like "gr.txt") to its contents */
export function buildSuggestionLists(
  wordLines: string[],
  titleLines: string[],
  isBlocked: (text: string) => boolean,
  sizes: ListSizes = defaultSizes,
): Map<string, string> {
  // words are letters with maybe an apostrophe, like "café" and "don't", which leaves out
  // wordfreq's numbers, symbols and "u.s"; titles were cleaned by rank-titles.ts
  const words = wordLines
    .filter((w) => /^\p{Script=Latin}[\p{Script=Latin}']*\p{Script=Latin}$/u.test(w))
    .slice(0, sizes.words)
    .filter((w) => !isBlocked(w));
  const titles = titleLines.filter((t) => t.length >= 2 && !isBlocked(t));

  const lists = new Map<string, string[]>();
  for (const a of fileChars) for (const b of fileChars) lists.set(a + b, []);
  for (const entry of mergeByRank(words, titles)) lists.get(listFile(toNormal(entry)))?.push(entry);

  const files = new Map<string, string>();
  for (const [name, list] of lists) files.set(`${name}.txt`, list.join('\n'));
  files.set('top.txt', mergeByRank(words.slice(0, sizes.top), titles.slice(0, sizes.top)).join('\n'));
  return files;
}

// Merges two ranked lists so the top 1% of one sits with the top 1% of the other. Where two
// entries have the same normal form, like "pokémon" and "pokemon", the more popular one stays.
function mergeByRank(a: string[], b: string[]): string[] {
  const seen = new Set<string>();
  return [...a.map((e, i) => [e, i / a.length] as const), ...b.map((e, i) => [e, i / b.length] as const)]
    .sort((x, y) => x[1] - y[1])
    .map(([e]) => e)
    .filter((e) => !seen.has(toNormal(e)) && seen.add(toNormal(e)));
}
