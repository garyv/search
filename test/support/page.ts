// Page helpers for the browser tests: finding things on the search page and getting to its views.
import type { Page } from '@playwright/test';
import type { Settings } from '@/page/types/settings.types.ts';

/** opens the page with these settings already saved, as on a return visit; later changes are kept */
export async function openWith(page: Page, settings: Settings, options?: Parameters<Page['goto']>[1]) {
  await page.addInitScript((json) => {
    if (sessionStorage.getItem('seeded')) return;
    localStorage.setItem('settings', json);
    sessionStorage.setItem('seeded', 'yes');
  }, JSON.stringify(settings));
  await page.goto('/', options);
}

export const searchBox = (page: Page) => page.getByRole('textbox', { name: 'Search', exact: true });
export const suggestions = (page: Page) => page.getByRole('option');
export const titleText = (page: Page) => page.locator('#text');
export const label = (page: Page) => page.locator('#label');

/** a search in the options panel: an engine's web search, or one of its others like 'Images' */
export function searchOption(page: Page, engine: string, kind?: string) {
  const row = page.locator('#options div').filter({ has: page.getByRole('button', { name: engine, exact: true }) });
  return row.getByRole('button', { name: kind ?? engine, exact: true });
}

export async function openOptions(page: Page) {
  await page.locator('#title').click();
}

export async function openSettings(page: Page) {
  await openOptions(page);
  await page.getByRole('button', { name: 'Advanced settings' }).click();
  await page.getByRole('button', { name: 'Exit settings' }).waitFor();
}
