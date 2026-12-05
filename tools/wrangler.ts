// Wrangler - Runs Wrangler with whichever secret files exist (tools/env-files.ts).
//
//   bun tools/wrangler.ts dev     - the local Worker gets secrets/worker.env and profanity.env as its environment
//   bun tools/wrangler.ts deploy  - uploads them as the Worker's secrets
//
// The profanity list is downloaded when it's missing, and deploying stops without it, since
// the suggestion lists the build just made would suggest profanity. secrets/cloudflare.env picks
// the account to deploy to; without it, Wrangler uses the account you're logged in with.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { readSecrets, secretPath } from './env-files.ts';
import { ensureProfanity } from './fetch-profanity.ts';

const [command = '', ...rest] = process.argv.slice(2);
const deploying = command === 'deploy';
if (!(await ensureProfanity()) && deploying) throw new Error('Not deploying without the profanity list');

// Wrangler takes one file of secrets to deploy, so both go into a file of their own for the upload
const uploadDir = deploying ? mkdtempSync(path.join(tmpdir(), 'wrangler-')) : undefined;
const workerFiles = uploadDir ? [uploadSecrets(uploadDir)] : (['worker.env', 'profanity.env'] as const).map(secretPath);
const secretsFlag = deploying ? '--secrets-file' : '--env-file';
const args = [command, ...rest, ...workerFiles.flatMap((file) => (file ? [secretsFlag, file] : []))];
const env = { ...readSecrets('cloudflare.env'), ...process.env };
const { status, error } = spawnSync('wrangler', args, { stdio: 'inherit', env });
if (uploadDir) rmSync(uploadDir, { recursive: true });
if (error) throw error; // run it from package.json's scripts, which put wrangler on the PATH
process.exit(status ?? 1);

/**
 * writes the Worker's secrets as one JSON file, which Wrangler reads without expanding $ in values
 * @returns the file's path
 */
function uploadSecrets(dir: string): string {
  const file = path.join(dir, 'worker.json');
  const secrets = { ...readSecrets('worker.env'), ...readSecrets('profanity.env') };
  writeFileSync(file, JSON.stringify(secrets), { mode: 0o600 });
  return file;
}
