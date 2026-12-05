// Loads the hand-written data files in test/data/.
import { readFileSync } from 'node:fs';

export const readLines = (name: string): string[] =>
  readFileSync(new URL(`../data/${name}`, import.meta.url), 'utf8')
    .trimEnd()
    .split('\n');
