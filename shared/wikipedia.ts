// Wikipedia titles - Turns Wikipedia page view data into things people search for.
//
// Shared by the trending Worker (yesterday's most read) and tools/rank-titles.ts (the
// monthly dumps behind the built lists).

// pages that aren't articles, and articles that aren't searched for by name
const skip =
  /^(main_page|-|undefined|null|search|(special|wikipedia|wp|file|image|media|category|template|help|portal|user|talk|draft|module|mediawiki|timedtext|book|topic|event|gadget|[^:]*_talk):.*|lists?_of_.*|deaths_in_.*)$/i;

/** "Avatar_(2009_film)" becomes "Avatar"; undefined for a page to leave out */
export function titleToSearch(title: string): string | undefined {
  if (skip.test(title)) return;
  return title.replace(/_\([^)]*\)/g, '').replace(/_/g, ' ');
}

/**
 * Whether views look like people rather than bots. People read Wikipedia on phones and
 * computers both, and steady bots don't, so one side needs 5-95% of the views. Wikipedia's
 * Top 25 Report uses the same test.
 */
export const looksHuman = (sideViews: number, allViews: number): boolean =>
  sideViews >= allViews * 0.05 && sideViews <= allViews * 0.95;
