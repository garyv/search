// Inline - Puts the styles and scripts the first paint needs into the page itself.
//
// Before, in src/index.html:
//   <link rel="stylesheet" href="./page/page.css" data-inline>
//   <script src="./page/settings.js" data-inline></script>
//   <script src="./page/look.js" data-inline></script>
//
// After:
//   <style>
//   …page.css…
//   </style>
//   <script>
//   …settings.js…
//   …look.js…
//   </script>
//
// The scripts are written as modules, so a reader can follow their names, and they lose their
// imports and exports here: they're classic scripts in the page, which share their top-level
// names. The app's imports from them go too, leaving blank lines, as the page made those names.
//   import { state } from '@/page/settings.js';  →  (a blank line)
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Plugin } from 'vite-plus';

export const inline = (): Plugin => ({
  name: 'inline',
  configureServer(server) {
    server.watcher.on('change', (file) => {
      if (inlinedFiles.has(file)) server.ws.send({ type: 'full-reload' });
    });
  },
  transformIndexHtml: { order: 'pre', handler: (html, { filename }) => inlineFiles(html, filename) },
  // before the bundler's TypeScript step, which prints .tsx files again in its own style
  transform: { order: 'pre', filter: { id: /\/src\/(?!page\/)[^?]*\.[jt]sx?$/ }, handler: removePageImports },
});

/** a <link> or <script> marked data-inline, capturing which it is and its href or src */
const markedTag = /<(link|script)\b(?=[^>]*\bdata-inline\b)[^>]*\b(?:href|src)="([^"]*)"[^>]*>(?:<\/script>)?/g;

/** an import from a script in src/page/ */
const pageImport = /^import\s[^;]*\bfrom\s+'@\/page\/[\w-]+\.js';$/gm;

/** every file put into the page, so the dev server can reload it when one changes */
const inlinedFiles = new Set<string>();

async function inlineFiles(html: string, htmlPath: string): Promise<string> {
  const tags = [...html.matchAll(markedTag)];
  const contents = await Promise.all(
    tags.map(async ([, kind, src]) => {
      const file = path.resolve(path.dirname(htmlPath), src);
      inlinedFiles.add(file);
      const text = await readFile(file, 'utf8');
      return kind === 'script' ? removeModuleSyntax(text) : text;
    }),
  );
  const page = tags.reduce((page, [tag, kind], i) => {
    const element = kind === 'link' ? 'style' : 'script';
    return page.replace(tag, () => `<${element}>\n${contents[i]}</${element}>`);
  }, html);
  // marked tags next to each other share one element
  return page.replace(/<\/(script|style)>\s*<\1>\n/g, '');
}

/** turns a module into a classic script by removing its imports and its export keywords */
const removeModuleSyntax = (script: string) => script.replace(/^import\s[^;]*;\n/gm, '').replace(/^export\s+/gm, '');

/** removes an app module's imports from the page's scripts, keeping its line numbers */
const removePageImports = (code: string) => code.replace(pageImport, (statement) => statement.replace(/[^\n]/g, ''));
