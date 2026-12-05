// A stand-in for the outside world the trending Worker reads: Google Trends and Wikipedia's top lists.
//
// Replaces the global fetch while a test runs. Scenarios are data: what Google is trending,
// and which days Wikipedia has published, each with its articles.
import { afterEach } from 'node:test';
import type { World } from './types/trending-sources.types.ts';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

export function fakeSources(world: World) {
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = input instanceof Request ? input.url : input.toString();
    if (url.startsWith('https://trends.google.com/')) {
      if (world.google === 'down') return new Response('', { status: 503 });
      const items = (world.google ?? []).map((title) => `<item>\n  <title>${title}</title>\n</item>`).join('');
      return new Response(`<rss><channel>${items}</channel></rss>`);
    }
    const top = url.match(/pageviews\/top\/en\.wikipedia\/(all-access|desktop)\/(\d{4}\/\d{2}\/\d{2})$/);
    if (top) {
      if (world.wikipedia === 'down') return new Response('', { status: 500 });
      const articles = world.wikipedia?.[top[2]];
      if (!articles) return new Response('', { status: 404 });
      const listed =
        top[1] === 'desktop'
          ? articles.filter((a) => a.desktop !== undefined).map((a) => ({ article: a.article, views: a.desktop }))
          : articles.map((a) => ({ article: a.article, views: a.views }));
      return Response.json({ items: [{ articles: listed }] });
    }
    throw new Error(`unexpected fetch: ${url}`);
  }) as typeof fetch;
}
