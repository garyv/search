// Fetch profanity - Writes secrets/profanity.env from the List of Dirty, Naughty, Obscene, and
// Otherwise Bad Words (CC BY 4.0), so the list isn't kept in this repo.
//
//   bun run profanity  - downloads it again
//
// The build and tools/wrangler.ts download it when the file is missing. It's pinned to one commit
// and checked against its hash, so it's the same every time and stays under the 5 KB Cloudflare
// allows a Worker secret. To move to a newer list, change both.
// https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { secretPath } from './env-files.ts';

const commit = '4638b970cb8d9d82789564fcba1f4a1eb508ff1a'; // the English list's last change, 2020-07-13
const sha256 = 'af851ecef1d5f212caba17339b12ac39cc2fef7d78c74876f67237644fcee8bd';
const url = `https://raw.githubusercontent.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words/${commit}/en`;
const file = fileURLToPath(new URL('../secrets/profanity.env', import.meta.url));

/** downloads the list and writes it to secrets/profanity.env, as PROFANITY=term, term, … */
export async function fetchProfanity(): Promise<void> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`profanity list: ${response.status} from ${url}`);
  const text = await response.text();
  if (createHash('sha256').update(text).digest('hex') !== sha256)
    throw new Error(`profanity list: ${url} isn't the list this was pinned to`);
  const terms = text.split('\n').map((term) => term.trim());
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `PROFANITY=${terms.filter(Boolean).join(', ')}\n`);
}

/**
 * downloads the list unless secrets/profanity.env is already there
 * @returns whether the file is there now
 */
export async function ensureProfanity(): Promise<boolean> {
  if (secretPath('profanity.env')) return true;
  try {
    await fetchProfanity();
    return true;
  } catch (error) {
    console.warn(`No profanity list, so no profanity is blocked: ${String(error)}`);
    return false;
  }
}

if (import.meta.main) await fetchProfanity();
