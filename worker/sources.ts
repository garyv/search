// Trending sources - Fetches what's trending right now from Google and Wikipedia.
//
// Each source returns its terms with points (trending.ts), or throws when it can't be read.
import { looksHuman, titleToSearch } from '../shared/wikipedia.ts';
import { score } from './trending.ts';
import type { Found, IsBlocked, TopList } from './types/trending.types.ts';

const DAY = 24 * 60 * 60 * 1000;

// Wikimedia turns away requests without a User-Agent that says who's calling
const headers = { 'user-agent': 'search-page-trending/1.0 (Cloudflare Worker)' };

/** Google's "Trending now" feed: about 10 searches that change through the day */
export async function googleTrends(isBlocked: IsBlocked): Promise<Found[]> {
  const response = await fetch('https://trends.google.com/trending/rss?geo=US');
  if (!response.ok) throw new Error(`Google Trends: ${response.status}`);
  const xml = await response.text();
  // the RSS is small and regular, so a regex does the job
  const titles = [...xml.matchAll(/<item>\s*<title>([^<]*)<\/title>/g)].map(([, title]) => decodeEntities(title));
  return score(titles, isBlocked);
}

/**
 * Wikipedia's 100 most read articles yesterday (UTC), or the day before when yesterday isn't
 * published yet. Titles missing from the desktop top list had too few desktop views to tell
 * people from bots, so they're left out.
 */
export async function wikipediaTop(now: number, isBlocked: IsBlocked): Promise<Found[]> {
  for (const daysAgo of [1, 2]) {
    const day = new Date(now - daysAgo * DAY).toISOString().slice(0, 10).replace(/-/g, '/');
    const [all, desktop] = await Promise.all(
      ['all-access', 'desktop'].map((access) =>
        fetch(`https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/${access}/${day}`, { headers }),
      ),
    );
    const failed = [all, desktop].find((r) => !r.ok && r.status !== 404);
    if (failed) throw new Error(`Wikipedia: ${failed.status}`);
    if (!all.ok || !desktop.ok) continue;
    const [allViews, desktopViews] = await Promise.all([views(all), views(desktop)]);
    const people = [...allViews].filter(([title, n]) => {
      const onDesktop = desktopViews.get(title);
      return onDesktop !== undefined && looksHuman(onDesktop, n);
    });
    return score(
      people.map(([title]) => titleToSearch(title)),
      isBlocked,
      100,
    );
  }
  throw new Error('Wikipedia: no top list for the last two days');
}

async function views(response: Response): Promise<Map<string, number>> {
  const data = (await response.json()) as TopList;
  return new Map(data.items[0].articles.map((a) => [a.article, a.views]));
}

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

export const decodeEntities = (s: string): string =>
  s.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (match, dec, hex, name) =>
    dec ? String.fromCodePoint(+dec) : hex ? String.fromCodePoint(parseInt(hex, 16)) : (entities[name] ?? match),
  );
