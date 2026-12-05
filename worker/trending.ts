// Trending scores - Ranks trending searches across sources and keeps a rolling few days.
//
// Each run adds points to the terms it found, and older points fade by half every DECAY, so
// a term trending today outranks one that trended big two days ago.
//
//   points - what one run gives a term: 1 for a source's top term down to 1/n for its last
//   score  - a term's points over time, decayed
//   state  - what's kept in KV: { at, terms: { term: [score, lastSeen] } }, times in ms
import type { Found, IsBlocked, State } from './types/trending.types.ts';

const HOUR = 60 * 60 * 1000;
/** in ms: a term's score halves this often */
export const DECAY = 12 * HOUR;
/** in ms: a term unseen this long is dropped */
export const KEEP = 72 * HOUR;

/** a source's terms, most popular first, tidied, filtered and given points by rank */
export function score(terms: (string | undefined)[], isBlocked: IsBlocked, limit = Infinity): Found[] {
  const kept = new Set<string>();
  for (const term of terms) {
    const tidy = term?.toLowerCase().trim().replace(/\s+/g, ' ');
    if (tidy && tidy.length > 1 && !isBlocked(tidy)) kept.add(tidy);
    if (kept.size === limit) break;
  }
  return [...kept].map((term, i) => ({ term, points: 1 - i / kept.size }));
}

/** the next state: old scores decayed, stale terms dropped, and each found term's points added */
export function merge(state: State | null, found: Found[], now: number): State {
  const decay = state ? 0.5 ** ((now - state.at) / DECAY) : 1;
  const terms: State['terms'] = {};
  for (const [term, [s, seen]] of Object.entries(state?.terms ?? {}))
    if (now - seen < KEEP) terms[term] = [s * decay, seen];
  for (const { term, points } of found) terms[term] = [(terms[term]?.[0] ?? 0) + points, now];
  for (const t of Object.values(terms)) t[0] = Math.round(t[0] * 1000) / 1000;
  return { at: now, terms };
}

/** the highest scoring terms, best first */
export function topTerms(state: State | null, count: number): string[] {
  return Object.entries(state?.terms ?? {})
    .sort((a, b) => b[1][0] - a[1][0])
    .slice(0, count)
    .map(([term]) => term);
}
