// Block list - Terms that are never suggested, by the built lists or the trending Worker.
//
// Searching for a blocked term still works; it just never autocompletes. The terms come from two
// comma-separated secrets, kept in secrets/ and out of the repo: BLOCKLIST, the site's own list
// (secrets/worker.env), and PROFANITY, downloaded by tools/fetch-profanity.ts
// (secrets/profanity.env). Without them, nothing is blocked.
//
// Terms match as whole words, ignoring case. Where a term has a space, a capital mid-word or
// an apostrophe, those are optional, and a plural or possessive ending is allowed: "MrBeast"
// also blocks "mr. beast", and "McDonald’s" blocks "mcdonalds".

/** makes the test for blocked text, from the terms in the BLOCKLIST and PROFANITY secrets */
export function blocker(...secrets: (string | undefined)[]): (text: string) => boolean {
  const terms = secrets.flatMap((secret) =>
    (secret ?? '')
      .split(',')
      .map((term) => term.trim())
      .filter(Boolean),
  );
  if (!terms.length) return () => false; // an empty pattern would match nearly anything
  const blocked = new RegExp(`(?<![\\p{L}\\p{N}])(?:${terms.map(toPattern).join('|')})(?:'?s)?(?![\\p{L}\\p{N}])`, 'u');
  return (text) => blocked.test(text.toLowerCase().replace(/’/g, "'"));
}

const toPattern = (term: string) =>
  term
    .replace(/’/g, "'")
    .replace(/(?<=[a-z])(?=[A-Z])/g, ' ')
    .toLowerCase()
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/'/g, "'?")
    .replace(/ /g, '[\\s.-]*');
