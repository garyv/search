// Trending types - The Worker's environment, and the trending terms it scores and keeps.
import type { KVNamespace } from '@cloudflare/workers-types/index.ts';

/** what Cloudflare gives the Worker: its KV namespace (wrangler.jsonc) and secrets (secrets/) */
export interface Env {
  TRENDING: KVNamespace;
  /** comma-separated terms to block (shared/blocklist.ts) */
  BLOCKLIST?: string;
  /** comma-separated profanity to block, from tools/fetch-profanity.ts */
  PROFANITY?: string;
}

/** a term one source found, with the points its rank gives it */
export interface Found {
  term: string;
  points: number;
}

/** what's kept in KV: when it was last merged, and each term's score and when it was last seen, in ms */
export interface State {
  at: number;
  terms: Record<string, [score: number, seen: number]>;
}

/** Wikipedia's list of most read articles for a day */
export interface TopList {
  items: { articles: { article: string; views: number }[] }[];
}

export type IsBlocked = (text: string) => boolean;
