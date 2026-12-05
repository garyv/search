// Suggestions - Serves the suggestion lists under suggest/, built from tools/data.
//
// The dev server answers from memory; a build writes them to dist/suggest/. They're built
// once per run, since the source data only changes when tools/data does. Terms in the BLOCKLIST
// and PROFANITY secrets are left out, and the profanity list is downloaded when it's missing.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import type { Connect, Plugin } from 'vite-plus';
// These stay relative, not "@/": vite.config.ts loads this file before Vite knows the alias.
import { blocker } from '../shared/blocklist.ts';
import { readSecrets } from '../tools/env-files.ts';
import { ensureProfanity } from '../tools/fetch-profanity.ts';
import { buildSuggestionLists } from '../tools/suggestion-lists.ts';

export const suggestions = (): Plugin => ({
  name: 'suggestions',
  configureServer(server) {
    server.middlewares.use('/suggest', serveList);
  },
  async writeBundle({ dir = 'dist' }) {
    this.info(await writeLists(dir));
  },
});

let lists: Promise<Map<string, string>> | undefined;

/**
 * builds the suggestion lists, once per run
 * @returns each list's text, by its file name, like top.txt
 */
const suggestionLists = () => (lists ??= buildLists());

async function buildLists() {
  const [words, titles] = await Promise.all([readDataFile('words.txt'), readDataFile('titles.txt'), ensureProfanity()]);
  const isBlocked = blocker(readSecrets('worker.env').BLOCKLIST, readSecrets('profanity.env').PROFANITY);
  return buildSuggestionLists(words.split('\n'), titles.split('\n'), isBlocked);
}

const readDataFile = (name: string) => readFile(new URL(`../tools/data/${name}`, import.meta.url), 'utf8');

const serveList: Connect.NextHandleFunction = (request, response, next) => {
  const fileName = request.url?.slice(1).split('?')[0] ?? '';
  suggestionLists().then((lists) => {
    const list = lists.get(fileName);
    if (list === undefined) return next();
    response.setHeader('content-type', 'text/plain; charset=utf-8');
    response.end(list);
  }, next);
};

/**
 * writes the suggestion lists to dir/suggest/
 * @returns a summary for the build's log
 */
async function writeLists(dir: string): Promise<string> {
  const lists = await suggestionLists();
  const outDir = path.join(dir, 'suggest');
  await mkdir(outDir, { recursive: true });
  await Promise.all([...lists].map(([fileName, list]) => writeFile(path.join(outDir, fileName), list)));
  const topList = lists.get('top.txt') ?? '';
  return `suggest/: ${lists.size} files, top.txt is ${(gzipSync(topList).length / 1024).toFixed(1)} KB gzipped`;
}
