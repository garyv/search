# Search

[![The search page](public/preview.png)](https://coolsearch.site)

A search start page at [coolsearch.site](https://coolsearch.site). Type a search, pick where it goes, and get suggestions as you type, including [what's trending](https://coolsearch.site/trending.json). Everything the first paint needs is inlined into the HTML, so the page is ready the moment it loads.

**Pick an engine.** Click the title for Google, DuckDuckGo, Brave and YouTube, with Images and AI searches for each that has them. [coolsearch.site/?engines](https://coolsearch.site/?engines) opens straight to them.

[![The engines](public/preview-engines.png)](https://coolsearch.site/?engines)

**Make it yours.** The gear opens the settings: colors, fonts, a background photo or gradient, the layout, suggestions, and your own engines. [coolsearch.site/?settings](https://coolsearch.site/?settings) opens straight to them.

[![The settings](public/preview-settings.png)](https://coolsearch.site/?settings)

[![A page with its own background and title font](public/preview-theme.png)](https://coolsearch.site/?settings)

It runs as one Cloudflare Worker on the free plan. The built page and suggestion lists are static assets. The Worker only runs to serve `/trending.json` and, once an hour, to collect trending searches into KV.

## Commands

Run with Bun. The code uses only Node APIs, so it runs on Node 24 too.

| Command                | What it does |
| ---------------------- | ------------ |
| `bun run dev`          | Dev server for the page, at http://localhost:2022. Trending searches come from coolsearch.site. |
| `bun run build`        | Builds the page and suggestion lists into `dist/`. |
| `bun run start`        | Builds, then runs the whole site with the Worker at http://localhost:8787, with the Worker's secrets. |
| `bun run profanity`    | Downloads the profanity list into `secrets/` again. The build does it when the file is missing. |
| `bun run trending`     | While `start` runs, runs the hourly job once, so `/trending.json` has something in it. |
| `bun run check`        | Formats, lints and type checks (Vite+: Oxfmt, Oxlint, tsgo). `bun run fix` fixes what it can. |
| `bun run test`         | Unit tests (`node:test`, run by Bun). |
| `bun run test:browser` | Browser tests against the real build in Chromium (Flashwright). |
| `bun run deploy`       | Builds and deploys to coolsearch.site, uploading the Worker's secrets. |
| `bun run deploy:beta`  | The same, to beta.coolsearch.site, from the `beta` branch. |

The first time, run `bun install`, then `bunx playwright install chromium` for the browser tests.

`bun install` also turns on a pre-commit hook (`.githooks/pre-commit`) that runs `check`, `test` and `test:browser` before each commit. `git commit --no-verify` skips it once. GitHub runs only `test`, on pushes to main and beta and on pull requests (`.github/workflows/ci.yml`).

## Layout

| Path        | What's there |
| ----------- | ------------ |
| `src/`      | The page, in JavaScript with JSDoc types. Shipped to browsers. |
| `src/page/` | The styles and scripts the first paint needs, which the build inlines into the page, so the first paint and a search need nothing else. |
| `src/app/`  | The app, built into page2.js and loaded after the page is parsed: options, suggestions, and the settings view. |
| `worker/`   | The Cloudflare Worker: trending sources, scoring, and `/trending.json`. |
| `shared/`   | Used by the Worker and the build, never shipped: the block list, and Wikipedia title clean-up. |
| `public/`   | Copied into `dist/` as they are: the About page, the icons, and `_headers`. |
| `build/`    | Vite plugins: JSX into HTML strings, inlining, the suggestion lists, tidying the output, and serving `/about` on the dev server. |
| `tools/`    | Builds the suggestion lists from `tools/data/`, the scripts that refresh that data, and `wrangler.ts`, which runs Wrangler with the secrets. |
| `secrets/`  | Kept out of the repo: the Cloudflare account, the block list and the profanity list. See Secrets. |
| `test/`     | `unit/` and `browser/` hold only scenarios; fakes and helpers are in `support/`, small data files in `data/`. |

Imports in `src/` that would need `..` start with `@/`, which is `src/` (set in `tsconfig.json` and `vite.config.ts`); files in the same folder use `./`. Files outside `src/` import each other with `..`, since `@/` can't reach them, and so do the files `vite.config.ts` loads, which are read before Vite knows the alias.

Types that take more than a line live in a `types/` folder next to the code that uses them, as `name.types.ts`, so the code itself stays plain JavaScript with short JSDoc.

## What depends on what

- `src/app/` imports from `src/page/`, never the other way. In the browser the page's scripts have already run as classic scripts, so the build removes those imports and the app uses the names the page made (`build/inline.ts`).
- `src/page/` scripts import only each other, and `src/index.html` lists them in an order that has each one after what it imports.
- `worker/`, `build/` and `tools/` share `shared/`, which is never shipped.
- `tools/suggestion-lists.ts` imports `toNormal()` and `listFile()` from `src/app/suggest.js`, so the built lists and what's typed are put in normal form the same way. It's the one place the build reaches into `src/`.
- Logic that doesn't touch the page has files of its own, so `test/unit/` can run it without a browser: `suggest.js`, `validate.js`, `read-settings.js` and `colors.js` in `src/app/`, and everything in `worker/` and `shared/`.

## Secrets

Anything with "secret" in its name stays out of git (`.gitignore`), and `secrets/` holds what this copy of the site needs that the repo doesn't:

| File                     | Holds | Used by |
| ------------------------ | ----- | ------- |
| `secrets/cloudflare.env` | `CLOUDFLARE_ACCOUNT_ID=…` | Wrangler, to pick the account to deploy to. |
| `secrets/worker.env`     | `BLOCKLIST=Term, Another term, …` | The build, to leave the terms out of the suggestion lists, and the Worker, as a secret, to leave them out of trending searches. |
| `secrets/profanity.env`  | `PROFANITY=…`, written by `tools/fetch-profanity.ts` | The same as `BLOCKLIST`, for profanity. |

`profanity.env` is downloaded from a pinned commit of the [List of Dirty, Naughty, Obscene, and Otherwise Bad Words](https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words) and checked against its hash, so it's the same everywhere. The build and `tools/wrangler.ts` download it when it's missing, and deploying stops without it, since the suggestion lists would then suggest profanity.

The other two are optional, as in a fresh copy of the repo. Without `worker.env`, only profanity is blocked. Without `cloudflare.env`, Wrangler uses the account you're logged in with. `bun run start` and `bun run deploy` hand the secrets to Wrangler through `tools/wrangler.ts`.

The KV namespace's id stays in `wrangler.jsonc`: it isn't a secret, and Wrangler can't read it from a file.

## Words

| Word        | Meaning |
| ----------- | ------- |
| engine      | One button in the options, with its own URL: "Google", or "Google Images". |
| site        | An engine's first word. The options have a row per site. |
| first paint | The page as it's first drawn, before the app loads: everything in `src/page/`. |
| settings    | What the person changed from the defaults, kept in localStorage. |
| state       | What the page works from: the settings, the engines, and the chosen engine. |
| entry       | A line in a suggestion list, with its normal form for matching. |
| normal form | What `toNormal()` makes of text: lowercase, without accents, with spaces collapsed, so what's typed and entries compare equal. |
| list file   | `suggest/<two characters>.txt`: every entry starting with those characters. |

## The build

`dist/` is readable: nothing is minified, and scripts are formatted in the source's style, but comments and blank lines are removed (`build/tidy.ts`).

The suggestion lists are built from `tools/data/words.txt` and `tools/data/titles.txt` during every build. To refresh that data, see the headers of `tools/export-words.py`, `tools/fetch-titles.sh` and `tools/rank-titles.ts`.

## Licence and credits

The code is MIT licensed (`LICENSE`). Some of the data it's built from has licences of its own:

| Data                    | From | Licence |
| ----------------------- | ---- | ------- |
| `tools/data/words.txt`  | [wordfreq](https://github.com/rspeer/wordfreq) | CC BY-SA 4.0 |
| `tools/data/titles.txt` | Wikipedia page views, from [Wikimedia's dumps](https://dumps.wikimedia.org/other/pageview_complete/) | CC0 |
| `secrets/profanity.env` | [List of Dirty, Naughty, Obscene, and Otherwise Bad Words](https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words), downloaded by the build, not kept in the repo | CC BY 4.0 |

The suggestion lists the build writes to `suggest/` include the wordfreq words, so they're CC BY-SA 4.0 too, whatever licence the code has.

The trending list comes from Wikipedia page views, through the Wikimedia Analytics API (CC0), and from Google Trends. Data source: Google Trends (https://www.google.com/trends).

Bugs and ideas go in [GitHub issues](https://github.com/garyv/search/issues).
