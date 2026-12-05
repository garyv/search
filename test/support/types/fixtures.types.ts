// Fixture types - The controls the browser tests have over the outside world (fixtures.ts).

export interface Outside {
  /** sets what /trending.json serves */
  trending(terms: string[]): void;
  /** makes /trending.json serve a page instead, as a host without the Worker might */
  noWorker(): void;
  /** counts the times the page asked the site for paths starting with this */
  requested(pathPrefix: string): number;
}
