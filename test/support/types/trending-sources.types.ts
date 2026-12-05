// Trending source types - The scenarios the fake Google and Wikipedia play (trending-sources.ts).

export interface Article {
  article: string;
  views: number;
  /** left out when it's missing from the desktop top list */
  desktop?: number;
}

export interface World {
  google?: string[] | 'down';
  /** day (yyyy/mm/dd) to its top articles; days left out aren't published yet */
  wikipedia?: Record<string, Article[]> | 'down';
}
