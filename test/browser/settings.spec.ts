import { expect, test } from '../support/fixtures.ts';
import { openOptions, openSettings, openWith, searchBox, searchOption, titleText } from '../support/page.ts';

test.describe('settings', () => {
  test('shows a customized look before the app module loads', async ({ page }) => {
    await page.route('**/page2.js', () => {}); // never answers
    await openWith(page, { title: 'Gary', pageColor: '#000000', layout: 'bottom' }, { waitUntil: 'commit' });
    await expect(titleText(page)).toHaveText('Gary');
    await expect(page).toHaveTitle('Gary');
    await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
    await expect(page.locator('html')).toHaveAttribute('data-layout', 'bottom');
  });

  test('changes apply at once and are kept for the next visit', async ({ page }) => {
    await page.goto('/');
    await openSettings(page);

    await test.step('title: edited in place', async () => {
      await page.getByRole('button', { name: 'Edit the title' }).click();
      await page.keyboard.press('ControlOrMeta+a');
      await page.keyboard.type('Hello');
      await page.keyboard.press('Enter');
      await expect(titleText(page)).toHaveText('Hello');
    });

    await test.step('title font: applies as it is typed', async () => {
      await page.getByLabel('Title font', { exact: true }).fill('Georgia, serif');
      await expect(titleText(page)).toHaveCSS('font-family', 'Georgia, serif, Tahoma, Verdana, sans-serif');
    });

    await test.step('body font: everything but the title', async () => {
      await page.getByLabel('Body font', { exact: true }).fill('Courier New, monospace');
      await expect(searchBox(page)).toHaveCSS('font-family', '"Courier New", monospace, system-ui, sans-serif');
      await expect(titleText(page)).toHaveCSS('font-family', 'Georgia, serif, Tahoma, Verdana, sans-serif');
    });

    await test.step('next visit: all kept', async () => {
      await page.reload();
      await expect(titleText(page)).toHaveText('Hello');
      await expect(titleText(page)).toHaveCSS('font-family', 'Georgia, serif, Tahoma, Verdana, sans-serif');
      await expect(searchBox(page)).toHaveCSS('font-family', '"Courier New", monospace, system-ui, sans-serif');
    });
  });

  test('says why a value is NOT saved once its field loses focus', async ({ page }) => {
    await page.goto('/');
    await openSettings(page);
    const background = page.getByLabel('Background', { exact: true });
    await background.fill('nonsense');
    await expect(page.getByText('Not saved: not an image URL or a CSS background')).toBeHidden();
    await background.blur();
    await expect(page.getByText('Not saved: not an image URL or a CSS background')).toBeVisible();
  });

  test('forgets a value it could NOT save when the settings view opens again', async ({ page }) => {
    await page.goto('/');
    await openSettings(page);
    const background = page.getByLabel('Background', { exact: true });
    const error = page.getByText('Not saved: not an image URL or a CSS background');
    await background.fill('nonsense');
    await background.blur();
    await expect(error).toBeVisible();
    await page.getByRole('button', { name: 'Exit settings' }).click();
    await openSettings(page);
    await expect(background).toHaveValue('');
    await expect(error).toBeHidden();
    await background.fill('nonsense again');
    await expect(error).toBeHidden(); // not until the field is left, as the first time
    await background.blur();
    await expect(error).toBeVisible();
  });

  test('every suggested background is accepted', async ({ page }) => {
    await page.goto('/');
    await openSettings(page);
    const background = page.getByLabel('Background', { exact: true });
    const suggestions = await page
      .locator('#s-backgrounds option')
      .evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
    expect(suggestions.length).toBeGreaterThan(0);
    for (const suggestion of suggestions) {
      await background.fill(suggestion);
      await background.blur();
      await expect(page.getByText('Not saved:')).toBeHidden();
    }
  });

  test('an image URL alone is a background, centered to cover the screen and staying put', async ({ page }) => {
    await page.goto('/');
    await openSettings(page);
    await page.getByLabel('Background', { exact: true }).fill('https://example.com/photo.jpg');
    const layer = (property: string) =>
      page.evaluate((name) => getComputedStyle(document.body, '::before').getPropertyValue(name), property);
    expect(await layer('background-image')).toBe('url("https://example.com/photo.jpg")');
    expect(await layer('background-size')).toBe('cover');
    expect(await layer('position')).toBe('fixed');
    expect(await layer('height')).toBe(`${page.viewportSize()?.height}px`);
    await expect(page.locator('html')).toHaveAttribute('data-image');
    await expect(page.locator('body')).not.toHaveCSS('text-shadow', 'none');
    await expect(titleText(page)).toHaveCSS('text-shadow', 'none');
  });

  test('a background gets a dark page color when none is set, and leaves a chosen one alone', async ({ page }) => {
    await page.goto('/');
    await openSettings(page);
    const pageColor = page.getByLabel('Page color', { exact: true });
    const background = page.getByLabel('Background', { exact: true });
    await background.fill('linear-gradient(red, blue)');
    await expect(pageColor).toHaveValue('#1c1c1c');
    await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(28, 28, 28)');

    await page.getByRole('button', { name: 'Put back the default background' }).click();
    await pageColor.fill('#ffffff');
    await background.fill('linear-gradient(red, blue)');
    await expect(pageColor).toHaveValue('#ffffff');
  });

  test('a title font that is NOT installed falls back to the default', async ({ page }) => {
    await page.goto('/');
    await openSettings(page);
    const width = (await titleText(page).boundingBox())?.width;
    await page.getByLabel('Title font', { exact: true }).fill('No Such Font');
    await expect(titleText(page)).toHaveCSS('font-family', /No Such Font/);
    expect((await titleText(page).boundingBox())?.width).toBe(width);
  });

  test('a suggested search name brings its URL, which typing the name does not', async ({ page }) => {
    await page.goto('/');
    await openSettings(page);
    const names = await page
      .locator('#s-engine-names option')
      .evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
    expect(names).toEqual(expect.arrayContaining(['Google', 'Brave AI', 'YouTube', 'Bing', 'Wikipedia Simple']));
    expect(new Set(names).size).toBe(names.length);

    await page.getByRole('button', { name: '+ Add a search engine' }).click();
    const name = page.getByLabel('Name').last();
    const url = page.getByLabel('Search URL').last();
    await name.pressSequentially('Reddit');
    await expect(url).toHaveValue('');

    // what the browser does when a suggestion is picked from the list
    await name.evaluate((input: HTMLInputElement) => {
      input.value = 'Wikipedia Simple';
      input.dispatchEvent(new InputEvent('input', { inputType: 'insertReplacementText', bubbles: true }));
    });
    await expect(url).toHaveValue('https://simple.wikipedia.org/wiki/Special:Search?search=%s');
  });

  test('a new search shows up in the options', async ({ page }) => {
    await page.goto('/');
    await openSettings(page);
    await page.getByRole('button', { name: '+ Add a search engine' }).click();
    await page.getByLabel('Name').last().fill('Wiki');
    await page.getByLabel('Search URL').last().fill('https://en.wikipedia.org/w/index.php?search=%s');
    await page.getByRole('button', { name: 'Exit settings' }).click();
    await openOptions(page);
    await expect(searchOption(page, 'Wiki')).toBeVisible();
  });

  test('/?settings opens the settings view', async ({ page }) => {
    await page.goto('/?settings');
    await expect(page.getByRole('button', { name: 'Exit settings' })).toBeFocused();
    await page.getByRole('button', { name: 'Exit settings' }).click();
    await expect(searchBox(page)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Exit settings' })).toBeHidden();
  });

  test('Back leaves the settings view', async ({ page }) => {
    await page.goto('/');
    await openSettings(page);
    await page.goBack();
    await expect(page.getByRole('button', { name: 'Exit settings' })).toBeHidden();
    await expect(searchBox(page)).toBeVisible();
  });

  test('downloads settings.json with what was changed', async ({ page }) => {
    await openWith(page, { title: 'Gary' });
    await openSettings(page);
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download Settings File' }).click();
    const file = await (await download).createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of file) chunks.push(chunk as Buffer);
    expect(JSON.parse(Buffer.concat(chunks).toString())).toEqual({ version: 1, title: 'Gary' });
  });

  test('uploading settings.json replaces the settings, skipping what it can NOT use', async ({ page }) => {
    await page.goto('/');
    await openSettings(page);
    await page.locator('#s-file').setInputFiles({
      name: 'settings.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ version: 1, title: 'Uploaded', layout: 'sideways' })),
    });
    await expect(page.getByText('Uploaded, except:')).toBeVisible();
    await expect(page.getByText('Skipped layout: not top, center or bottom.')).toBeVisible();
    await expect(titleText(page)).toHaveText('Uploaded');
  });

  test('links to the About page', async ({ page }) => {
    await page.goto('/');
    await openSettings(page);
    await page.getByRole('link', { name: 'About Search' }).click();
    await expect(page).toHaveTitle('About Search');
    await expect(page.getByRole('heading', { name: 'Privacy' })).toBeVisible();
  });
});
