import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import worker from '../../worker/index.ts';
import { fakeKV } from '../support/kv.ts';
import { fakeSources } from '../support/trending-sources.ts';

const now = Date.UTC(2026, 10, 24, 12); // yesterday is 2026/11/23
const run = (env: Parameters<typeof worker.scheduled>[1]) => worker.scheduled({ scheduledTime: now }, env);
const terms = (state: { terms: Record<string, unknown> }) => Object.keys(state.terms);

describe('trending.json', () => {
  it('serves the best scoring terms first, cached for 15 minutes', async () => {
    const { env } = fakeKV({ state: { at: 0, terms: { low: [1, 0], high: [2, 0] } } });
    const response = await worker.fetch(new Request('https://coolsearch.site/trending.json'), env);
    assert.deepEqual(await response.json(), ['high', 'low']);
    assert.equal(response.headers.get('cache-control'), 'public, max-age=900');
  });

  it('serves an empty list before the first run', async () => {
    const response = await worker.fetch(new Request('https://coolsearch.site/trending.json'), fakeKV().env);
    assert.deepEqual(await response.json(), []);
  });

  it('answers 404 for any other path', async () => {
    const response = await worker.fetch(new Request('https://coolsearch.site/other'), fakeKV().env);
    assert.equal(response.status, 404);
  });
});

describe('hourly run', () => {
  it('collects Google trends and the articles people read on Wikipedia yesterday', async () => {
    fakeSources({
      google: ['Tom &amp; Jerry', 'Eclipse'],
      wikipedia: {
        '2026/11/23': [
          { article: 'Avatar_(2009_film)', views: 1000, desktop: 400 },
          { article: 'Special:Search', views: 900, desktop: 400 },
          { article: 'Neatsville,_Kentucky', views: 800, desktop: 800 }, // all desktop: a bot
          { article: 'JSON-LD', views: 700 }, // too few desktop views to tell
        ],
      },
    });
    const { env, read } = fakeKV();
    await run(env);
    assert.deepEqual(terms(read('state')).sort(), ['avatar', 'eclipse', 'tom & jerry']);
  });

  it('leaves out the terms in the BLOCKLIST secret', async () => {
    fakeSources({ google: ['Eclipse', 'Avatar'], wikipedia: { '2026/11/23': [] } });
    const { env, read } = fakeKV();
    await run({ ...env, BLOCKLIST: 'Eclipse' });
    assert.deepEqual(terms(read('state')), ['avatar']);
  });

  it("reads the day before when yesterday's Wikipedia list isn't published yet", async () => {
    fakeSources({ wikipedia: { '2026/11/22': [{ article: 'Eclipse', views: 1000, desktop: 500 }] } });
    const { env, read } = fakeKV();
    await run(env);
    assert.deepEqual(terms(read('state')), ['eclipse']);
  });

  it('keeps the last list when every source fails', async () => {
    fakeSources({ google: 'down', wikipedia: 'down' });
    const last = { at: 0, terms: { eclipse: [1, 0] } };
    const { env, read } = fakeKV({ state: last });
    const logged = console.error;
    console.error = () => {};
    try {
      await run(env);
    } finally {
      console.error = logged;
    }
    assert.deepEqual(read('state'), last);
  });
});
