// Suggestion lists for suggest(), filed by their first two characters the way the page loads them.
import { toNormal, listFile, toEntries } from '@/app/suggest.js';
import type { Entry } from '@/app/types/suggest.types.ts';

export function lists(popular: string[], { trending = [] as string[], most = 6 } = {}) {
  const entries = toEntries(popular);
  return {
    trending: toEntries(trending),
    entriesFor: (normal: string): Entry[] => entries.filter(([f]) => listFile(f) === listFile(toNormal(normal))),
    most,
  };
}
