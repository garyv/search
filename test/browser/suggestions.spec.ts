import { expect, test } from '../support/fixtures.ts';
import { openWith, searchBox, suggestions } from '../support/page.ts';

test.describe('suggestions', () => {
  test('suggests trending searches first, then popular ones', async ({ page, outside }) => {
    outside.trending(['weather tomorrow']);
    await page.goto('/');
    await searchBox(page).pressSequentially('wea');
    await expect(suggestions(page).first()).toHaveText('weather tomorrow');
    await expect(suggestions(page)).toHaveCount(6);
    for (const text of await suggestions(page).allTextContents()) expect(text).toMatch(/^wea/);
  });

  test('arrow keys put a suggestion in the box, and Escape puts back what was typed', async ({ page, outside }) => {
    outside.trending(['weather tomorrow']);
    await page.goto('/');
    await searchBox(page).pressSequentially('wea');
    await expect(suggestions(page).first()).toHaveText('weather tomorrow');

    await test.step('down: the first suggestion fills the box', async () => {
      await searchBox(page).press('ArrowDown');
      await expect(searchBox(page)).toHaveValue('weather tomorrow');
    });

    await test.step('escape: back to what was typed, with the list closed', async () => {
      await searchBox(page).press('Escape');
      await expect(searchBox(page)).toHaveValue('wea');
      await expect(suggestions(page)).toHaveCount(0);
    });
  });

  test('clicking a suggestion searches for it', async ({ page, outside }) => {
    outside.trending(['weather tomorrow']);
    await page.goto('/');
    await searchBox(page).pressSequentially('wea');
    await suggestions(page).first().click();
    await expect(page).toHaveURL('https://www.google.com/search?udm=14&q=weather%20tomorrow');
  });

  test('still suggests popular searches without the Worker, and warns', async ({ page, outside }) => {
    outside.noWorker();
    const warning = page.waitForEvent('console', (message) => message.type() === 'warning');
    await page.goto('/');
    await page.waitForLoadState('load');
    await searchBox(page).pressSequentially('wea');
    await expect(suggestions(page).first()).toHaveText(/^wea/);
    expect((await warning).text()).toMatch(/^No trending searches: SyntaxError/);
  });

  test('does NOT download any lists when suggestions are off', async ({ page, outside }) => {
    await openWith(page, { suggestions: false });
    await searchBox(page).pressSequentially('wea');
    await page.waitForLoadState('load');
    await expect(suggestions(page)).toHaveCount(0);
    expect(outside.requested('/suggest/') + outside.requested('/trending.json')).toBe(0);
  });
});
