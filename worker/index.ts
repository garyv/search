// Worker - Collects trending searches every hour and serves them as /trending.json.
//
// Everything else on the site is a static file from dist/, which Cloudflare serves without
// running this. The hourly Cron Trigger is set in wrangler.jsonc.
import type { ScheduledController } from '@cloudflare/workers-types/index.ts';
import { blocker } from '../shared/blocklist.ts';
import { googleTrends, wikipediaTop } from './sources.ts';
import { merge, topTerms } from './trending.ts';
import type { Env, State } from './types/trending.types.ts';

export default {
  async scheduled(controller: Pick<ScheduledController, 'scheduledTime'>, env: Env): Promise<void> {
    const now = controller.scheduledTime;
    const isBlocked = blocker(env.BLOCKLIST, env.PROFANITY);
    const results = await Promise.allSettled([googleTrends(isBlocked), wikipediaTop(now, isBlocked)]);
    const found = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : (console.error(r.reason), [])));
    if (!found.length) return; // keeps the last good list
    const state = await env.TRENDING.get<State>('state', 'json');
    await env.TRENDING.put('state', JSON.stringify(merge(state, found, now)));
  },

  async fetch(request: Request, env: Env): Promise<Response> {
    if (new URL(request.url).pathname !== '/trending.json') return new Response('Not found', { status: 404 });
    const state = await env.TRENDING.get<State>('state', { type: 'json', cacheTtl: 300 });
    return Response.json(topTerms(state, 500), { headers: { 'cache-control': 'public, max-age=900' } });
  },
};
