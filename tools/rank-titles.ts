// Rank titles - The 150,000 most viewed English Wikipedia titles, cleaned up to read like searches.
//
// Reads two months of fetch-titles.sh output and prints one title per line, most viewed first.
//
//   bun tools/rank-titles.ts enwiki-2026-09.tsv enwiki-2026-10.tsv > tools/data/titles.txt
//
// Some traffic is bots the dump counts as people. Two checks drop it:
// - A title scores its smaller month, so it needs real traffic in both. That drops one-off
//   spikes.
// - A month only counts if its views look human (looksHuman in shared/wikipedia.ts). "JSON-LD"
//   got under 1% of its millions of views on phones, where YouTube got 52%.
import { readFileSync } from 'node:fs';
import { looksHuman, titleToSearch } from '../shared/wikipedia.ts';

const clean = (title: string) => titleToSearch(title)?.trim().replace(/\s+/g, ' ').toLowerCase();

// for each title, [views, views on phones] in each month; titles that clean the same add up
const views = new Map<string, [number, number][]>();
const months = process.argv.slice(2);
months.forEach((file, i) => {
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const [raw, all, phone] = line.split('\t');
    const title = raw && clean(raw);
    if (!title || title.length < 2 || title.length > 60) continue;
    let byMonth = views.get(title);
    if (!byMonth) views.set(title, (byMonth = months.map(() => [0, 0])));
    byMonth[i][0] += +all;
    byMonth[i][1] += +phone;
  }
});

const humanViews = ([all, phone]: [number, number]) => (looksHuman(phone, all) ? all : 0);
const ranked = [...views]
  .map(([title, byMonth]) => [title, Math.min(...byMonth.map(humanViews))] as const)
  .filter(([, n]) => n > 0)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 150000);
process.stdout.write(ranked.map(([title]) => title).join('\n') + '\n');
