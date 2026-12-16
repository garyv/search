# Tests

How tests are written here. A test suite should read as a plain description of what the site does. Someone new should learn the behavior from the test names alone, and a failure should point at one behavior.

## Running them

- `bun run test` runs the unit tests in `test/unit`, with `node:test` run by Bun.
- `bun run test:browser` runs the browser tests in `test/browser`, with Flashwright: Playwright's runner with a faster browser layer, installed under the `@playwright/test` name. Each run builds the site and serves it on a port of its own, so it always tests what's in `src`.
- The pre-commit hook runs both, after `bun run check`. GitHub runs only the unit tests, on pushes to main and beta and on pull requests.

## Choosing a runner

- **Start with `node:test`** and `node:assert/strict`. They're built in and add no dependencies. Ranking suggestions, tidying queries, reading settings and the Worker's trending job are all tested this way.
- **Use the browser tests when the behavior lives in the page**: typing, keys, focus, layout, what's saved between visits, and where a search goes. They run the real build in real Chromium and fake only the outside world. That beats unit-level mocks of the DOM, which need a large harness and still miss real browser behavior.

## What makes a test worth keeping

Test the features that matter, not every function or branch. A green run should show that those features work, and each red test should name the feature that broke. A small suite gets read, run often, and trusted. When a draft suite looks large, check each test against the features and cut the ones that don't map to one.

- It tests what a user or another system sees, not internal calls or state. A search test checks the address the browser went to, not which function built it.
- It costs what it earns. Cut tests that repeat another test's coverage. Merge checks that need the same expensive setup into one test with steps.

## Fakes

The goal is tests you can trust without reading the fakes.

- Prefer the real thing when you can run it. Fake only what you don't own or can't run: search engines, Google Trends, Wikipedia, Cloudflare's KV.
- Fake at the boundary the code already has: the network, storage, injected globals like `fetch`. Don't change production code to make it testable.
- One small fake per concept, with controls named in domain terms (`outside.trending(terms)`, `outside.noWorker()`, `outside.requested(path)`). Keep scenarios as data.
- If a fake grows past about 150 lines, stop and rethink the design.
- Don't mock the unit under test.

The fakes in `test/support/`:

- `fixtures.ts` gives every browser test an `outside` fixture. It serves `/trending.json`, answers every search engine with a blank results page so a test can check where a search went, and fails the test if the page throws an error it doesn't catch.
- `trending-sources.ts` replaces `fetch` with Google Trends and Wikipedia's top lists, from a scenario like `{ google: ['eclipse'], wikipedia: 'down' }`.
- `kv.ts` is an in-memory stand-in for the Worker's `TRENDING` KV namespace.

## Known bugs and current behavior

When testing code you aren't changing, keep the suite green. Pin what the code does today. For a known bug, add a skipped test (`it.todo`, or `test.fixme` in Playwright) that asserts the intended behavior, with a one-line comment naming the bug. The fix turns it on.

## Structure and wording

- **One `describe` per thing**, named with a short noun (`suggestions`, `merge`). Nest one level at most, for a variant (`bottom layout`).
- **Each test names one behavior** as a plain sentence: "drops blocked, empty and one-letter terms".
- **Name things instead of using pronouns.** Write "searches the chosen engine", not "searches with it".
- **Capitalize `NOT`** so negative cases stand out: "does NOT leave the page for an empty search".
- **Put details in step names** (Playwright `test.step`), as `context: outcome`, for example "escape: back to what was typed, with the list closed".
- **Test files hold only scenarios.** Setup, fakes, and page helpers like `searchBox(page)` and `openWith(page, settings)` live in `test/support/`.
- Otherwise follow the comment style in [coding-style.md](coding-style.md): lowercase prose, short sentences, plain punctuation.

## Test data

Keep data files small and hand-written, covering every branch the code walks, not copies of production data. `test/data/words.txt` and `titles.txt` are a few lines each, picked for their edge cases: an accent (`café`), an apostrophe (`don't`), a number, a blocked word, a single letter. Load them with `readLines` from `test/support/data.ts` instead of inlining large literals.

## Examples

`node:test`, for a function that builds a search address from an engine's template:

```ts
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { searchUrl } from '../../src/page/search-url.ts';

const duckDuckGo = 'https://duckduckgo.com/?q=%s';

describe('searchUrl', () => {
  it('puts the query in place of %s', () => {
    assert.equal(searchUrl(duckDuckGo, 'cheap flights'), 'https://duckduckgo.com/?q=cheap%20flights');
  });

  it('encodes characters that would end the query early', () => {
    assert.equal(searchUrl(duckDuckGo, 'salt & pepper'), 'https://duckduckgo.com/?q=salt%20%26%20pepper');
  });

  it('does NOT build an address for a blank query', () => {
    assert.equal(searchUrl(duckDuckGo, '   '), undefined);
  });
});
```

Playwright Test, with the `outside` fixture and page helpers from `test/support/`:

```ts
import { expect, test } from '../support/fixtures.ts';
import { openWith, searchBox, suggestions } from '../support/page.ts';

test.describe('suggestions', () => {
  test('suggests trending searches first, and clicking one searches for it', async ({ page, outside }) => {
    outside.trending(['eclipse tonight']);
    await page.goto('/');
    await searchBox(page).pressSequentially('ecl');

    await test.step('typing: the trending search comes first', async () => {
      await expect(suggestions(page).first()).toHaveText('eclipse tonight');
    });

    await test.step('click: searches for the whole suggestion', async () => {
      await suggestions(page).first().click();
      await expect(page).toHaveURL('https://www.google.com/search?udm=14&q=eclipse%20tonight');
    });
  });

  test('still suggests popular searches without the Worker', async ({ page, outside }) => {
    outside.noWorker();
    await page.goto('/');
    await searchBox(page).pressSequentially('wea');
    await expect(suggestions(page).first()).toHaveText(/^wea/);
  });

  // known bug: a suggestion with an emoji is cut off after the emoji; the fix turns this on
  test.fixme('suggests a trending search with an emoji in full', async ({ page, outside }) => {
    outside.trending(['🎄 tree lighting']);
    await page.goto('/');
    await searchBox(page).pressSequentially('🎄');
    await expect(suggestions(page).first()).toHaveText('🎄 tree lighting');
  });

  test.describe('bottom layout', () => {
    test('up arrow goes into the list, which sits above the box', async ({ page, outside }) => {
      outside.trending(['weather tomorrow']);
      await openWith(page, { layout: 'bottom' });
      await searchBox(page).pressSequentially('wea');
      await searchBox(page).press('ArrowUp');
      await expect(searchBox(page)).toHaveValue('weather tomorrow');
    });
  });
});
```
