// Env files - Reads the secrets/ folder, which stays out of the repo, so any file in it may be missing.
//
//   secrets/cloudflare.env - CLOUDFLARE_ACCOUNT_ID, the account Wrangler deploys to
//   secrets/worker.env     - the Worker's secrets, which the build reads too: BLOCKLIST, the
//                            comma-separated terms that are never suggested (shared/blocklist.ts)
//   secrets/profanity.env  - PROFANITY, the same for profanity, written by fetch-profanity.ts and
//                            given to the Worker as a secret too
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

export type SecretFile = 'cloudflare.env' | 'worker.env' | 'profanity.env';

/**
 * finds a file in secrets/
 * @returns its path, or undefined when it isn't there, as in a fresh copy of the repo
 */
export function secretPath(name: SecretFile): string | undefined {
  const path = fileURLToPath(new URL(`../secrets/${name}`, import.meta.url));
  return existsSync(path) ? path : undefined;
}

/**
 * reads a file in secrets/
 * @returns its variables, or none when it isn't there
 */
export function readSecrets(name: SecretFile): Record<string, string | undefined> {
  const path = secretPath(name);
  return path ? parseEnv(readFileSync(path, 'utf8')) : {};
}
