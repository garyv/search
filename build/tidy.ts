// Tidy - remove comments or blank lines.

import { readFile } from 'node:fs/promises';
import { minifySync, type Plugin } from 'vite-plus';
import { format, type FormatConfig } from 'vite-plus/fmt';

export const tidy = (style: FormatConfig): Plugin => ({
  name: 'tidy',
  apply: 'build',
  enforce: 'pre',
  load: { filter: { id: /\.css\?raw$/ }, handler: loadRawCss },
  // after the bundler's last pass over the chunks, which prints them again
  async generateBundle(_, bundle) {
    for (const file of Object.values(bundle)) if (file.type === 'chunk') file.code = await tidyScript(file.code, style);
  },
  transformIndexHtml: { order: 'post', handler: (html) => tidyPage(html, style) },
});

/** removes a script's comments and blank lines, and formats it in the given style */
export async function tidyScript(code: string, style: FormatConfig): Promise<string> {
  const minifyOptions = { compress: false, mangle: false, codegen: { removeWhitespace: false } } as const;
  const withoutComments = minifySync('script.js', code, minifyOptions);
  const { code: formatted, errors } = await format('script.js', withoutComments.code, {
    ...style,
    objectWrap: 'collapse',
  });
  if (errors.length) throw new Error(errors.map((error) => error.message).join('\n'));
  return removeBlankLines(formatted);
}

/** loads a stylesheet imported with ?raw without its comments, as a template literal so it keeps its lines */
async function loadRawCss(id: string): Promise<string> {
  const css = removeCssComments(await readFile(id.slice(0, -'?raw'.length), 'utf8'));
  return `const css = \`${css.replace(/[`\\]|\$\{/g, '\\$&')}\`;\nexport default css;`;
}

async function tidyPage(html: string, style: FormatConfig): Promise<string> {
  const scripts = await Promise.all(
    [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, code]) => tidyScript(code, style)),
  );
  const page = html
    .replace(/<style>([\s\S]*?)<\/style>/g, (_, css: string) => `<style>\n${removeCssComments(css)}</style>`)
    .replace(/<script>[\s\S]*?<\/script>/g, () => `<script>\n${scripts.shift()}</script>`);
  return removeBlankLines(removeHtmlComments(moveAppScript(page)));
}

/** removes /* comments *\/, but not from strings */
export const removeCssComments = (css: string): string =>
  removeBlankLines(
    css.replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|[ \t]*\/\*[\s\S]*?\*\//g, (_, string = '') => string),
  );

export const removeHtmlComments = (html: string): string =>
  removeBlankLines(html.replace(/[ \t]*<!--[\s\S]*?-->/g, ''));

export const removeBlankLines = (text: string): string => text.replace(/^[ \t]*(?:\n|$)/gm, '');

/** Vite puts the app's script in <head>, so it goes back to the end of <body>, as in src/index.html */
export function moveAppScript(html: string): string {
  const appScript = /[ \t]*<script type="module"[^>]*\bsrc="([^"]*)"[^>]*><\/script>\n/;
  const [, src] = html.match(appScript) ?? [];
  if (!src) throw new Error('No app script in the page');
  return html.replace(appScript, '').replace('</body>', `<script type="module" src="${src}"></script>\n</body>`);
}
