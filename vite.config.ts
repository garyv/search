// Vite+ config - Builds src/ into dist/, and sets up linting and formatting.
//
// The first-paint styles and scripts are inlined into the page (build/inline.ts), and the app
// is page2.js. Nothing is minified, but comments and blank lines are removed (build/tidy.ts).
import { defineConfig } from 'vite-plus';
import { cleanUrls } from './build/clean-urls.ts';
import { inline } from './build/inline.ts';
import { jsx } from './build/jsx.ts';
import { suggestions } from './build/suggestions.ts';
import { tidy } from './build/tidy.ts';

const style = { singleQuote: true, printWidth: 120 };

export default defineConfig({
  root: 'src',
  publicDir: '../public',
  resolve: { alias: { '@': `${import.meta.dirname}/src` } }, // "@/page/dom.js" is src/page/dom.js, as in tsconfig.json
  plugins: [jsx(), inline(), suggestions(), tidy(style), cleanUrls()],
  // there's no Worker locally, so trending searches come from the live site
  server: {
    port: 2022,
    host: true,
    allowedHosts: ['.local'],
    proxy: { '/trending.json': { target: 'https://coolsearch.site', changeOrigin: true } },
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    target: ['chrome123', 'firefox120', 'safari17.5'], // the first with light-dark(); src/legacy.js fills in for older ones
    minify: false,
    modulePreload: { polyfill: false },
    rolldownOptions: {
      input: ['src/index.html', 'src/legacy.js'], // legacy.js is imported by its address only (app/state.js), so it's an entry of its own
      output: { entryFileNames: ({ name }) => (name === 'legacy' ? 'legacy.js' : 'page2.js'), topLevelVar: false },
    },
  },
  lint: {
    ignorePatterns: ['dist/**', 'tools/data/**'],
    options: { typeAware: true, typeCheck: true },
    overrides: [
      // node:test's describe and it return promises the runner tracks itself
      { files: ['test/**'], rules: { 'typescript/no-floating-promises': 'off' } },
      // fills check for and set built-in functions, which is all this rule sees
      { files: ['src/legacy.js'], rules: { 'typescript/unbound-method': 'off' } },
    ],
  },
  fmt: {
    ...style,
    // Markdown tables follow the coding style, which pads all but the last column
    ignorePatterns: ['dist/**', 'tools/data/**', 'src/index.html', 'public/about.html', '**/*.md'],
  },
});
