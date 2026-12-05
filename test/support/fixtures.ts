// Fixtures for the browser tests, which fake the outside world the page talks to.
//
//   outside.trending(terms) - what /trending.json serves; empty unless set
//   outside.noWorker()      - /trending.json serves a page instead, as a host without the Worker might
//   outside.requested(path) - how many times the page asked the site for a path
//
// Search engines answer every search with a blank results page, so a test can check where a
// search went. Everything else is the real build, served by vp preview. A test fails if the
// page throws an error it doesn't catch.
import { test as base, expect } from '@playwright/test';
import type { Outside } from './types/fixtures.types.ts';

export const test = base.extend<{ outside: Outside }>({
  outside: [
    async ({ page, baseURL }, use) => {
      let trending: string[] | null = [];
      const paths: string[] = [];
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('request', (request) => {
        if (request.url().startsWith(String(baseURL))) paths.push(new URL(request.url()).pathname);
      });
      await page.route('**/trending.json', (route) =>
        route.fulfill(trending ? { json: trending } : { contentType: 'text/html', body: '<!doctype html>' }),
      );
      await page.route(
        (url) => url.origin !== new URL(String(baseURL)).origin,
        (route) => route.fulfill({ contentType: 'text/html', body: '<title>Results</title>' }),
      );
      await use({
        trending: (terms) => {
          trending = terms;
        },
        noWorker: () => {
          trending = null;
        },
        requested: (prefix) => paths.filter((path) => path.startsWith(prefix)).length,
      });
      expect(errors, 'errors the page threw').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
