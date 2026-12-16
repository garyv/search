import { expect, test } from '../support/fixtures.ts';
import { label, openOptions, openSettings, searchBox, searchOption } from '../support/page.ts';

test.describe('search', () => {
  test('searches Google with AI results off', async ({ page }) => {
    await page.goto('/');
    await searchBox(page).fill('  cheap   flights ');
    await searchBox(page).press('Enter');
    await expect(page).toHaveURL('https://www.google.com/search?udm=14&q=cheap%20flights');
  });

  test('Enter searches in a browser without requestSubmit (Safari before 16)', async ({ page }) => {
    await page.addInitScript(() => {
      // @ts-expect-error removing what old Safari lacks
      delete HTMLFormElement.prototype.requestSubmit;
    });
    await page.goto('/');
    await searchBox(page).fill('cheap flights');
    await searchBox(page).press('Enter');
    await expect(page).toHaveURL('https://www.google.com/search?udm=14&q=cheap%20flights');
  });

  test('does NOT leave the page for an empty search', async ({ page }) => {
    await page.goto('/');
    await searchBox(page).fill('   ');
    await searchBox(page).press('Enter');
    await expect(searchBox(page)).toBeFocused();
    expect(new URL(page.url()).pathname).toBe('/');
  });

  test('grows the search box as the text wraps', async ({ page }) => {
    await page.goto('/');
    const oneLine = (await searchBox(page).boundingBox())?.height ?? 0;
    await searchBox(page).fill('a long search that keeps going '.repeat(8));
    expect((await searchBox(page).boundingBox())?.height).toBeGreaterThan(oneLine * 1.5);
  });

  test('Command or Control Z after clearing puts the search back, ready to type on', async ({ page }) => {
    await page.goto('/');
    await searchBox(page).fill('cheap flights');
    await page.getByRole('button', { name: 'Clear' }).click();
    await expect(searchBox(page)).toHaveValue('');
    await page.keyboard.press('ControlOrMeta+z');
    await expect(searchBox(page)).toHaveValue('cheap flights');
    await expect(searchBox(page)).toBeFocused();
    await page.keyboard.type(' to Oslo');
    await expect(searchBox(page)).toHaveValue('cheap flights to Oslo');
  });

  test('does NOT take Command or Control Z from another field after clearing', async ({ page }) => {
    await page.goto('/');
    await searchBox(page).fill('cheap flights');
    await page.getByRole('button', { name: 'Clear' }).click();
    await openSettings(page);
    await page.getByLabel('Body font', { exact: true }).fill('Georgia');
    await page.keyboard.press('ControlOrMeta+z');
    await expect(searchBox(page)).toHaveValue('');
  });

  test('while the options are open the title is NOT a button, and Escape closes them', async ({ page }) => {
    await page.goto('/');
    const title = page.locator('#title');
    await title.focus();
    await page.keyboard.press('Enter');
    await expect(searchOption(page, 'Google')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(searchOption(page, 'Google')).toBeHidden();
    await expect(title).toBeFocused();

    await title.click();
    const box = (await title.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await expect(searchOption(page, 'Google')).toBeVisible();
  });

  test('/?engines opens the options, ready to pick with the keyboard', async ({ page }) => {
    await page.goto('/?engines');
    await expect(searchOption(page, 'Google')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(searchOption(page, 'Google')).toBeHidden();
  });

  test('remembers the chosen search across visits', async ({ page }) => {
    await page.goto('/');
    await openOptions(page);
    await searchOption(page, 'Brave', 'Images').click();

    await test.step('choosing: labels the title with the kind of search', async () => {
      await expect(label(page)).toHaveText('Images');
    });

    await test.step('next visit: still chosen, and searches with it', async () => {
      await page.reload();
      await expect(label(page)).toHaveText('Images');
      await searchBox(page).fill('otters');
      await searchBox(page).press('Enter');
      await expect(page).toHaveURL('https://search.brave.com/images?q=otters');
    });
  });

  test('an older browser gets legacy.js, and the options still work', async ({ page, outside }) => {
    // like Firefox before 119: no Map.groupBy, and ARIA properties that aren't attributes
    await page.addInitScript(() => {
      Reflect.deleteProperty(Map, 'groupBy');
      for (const name of [
        'ariaAutoComplete',
        'ariaExpanded',
        'ariaInvalid',
        'ariaLabel',
        'ariaPressed',
        'ariaSelected',
      ])
        Reflect.deleteProperty(Element.prototype, name);
    });
    await page.goto('/');
    await expect(page.locator('#options button').first()).toBeAttached(); // the app waits for legacy.js
    await openOptions(page);
    await expect(page.locator('#title')).toHaveAttribute('aria-expanded', 'true');
    await expect(searchOption(page, 'Google')).toBeFocused();
    await searchOption(page, 'Brave', 'Images').click();
    await expect(label(page)).toHaveText('Images');
    await expect(searchOption(page, 'Brave', 'Images')).toHaveAttribute('aria-pressed', 'true');
    expect(outside.requested('/legacy.js')).toBe(1);
  });

  test('a browser without field-sizing gets legacy.js, and the search box still grows', async ({ page, outside }) => {
    // like Safari before 26.2
    await page.addInitScript(() => {
      const supports = CSS.supports.bind(CSS) as (...args: string[]) => boolean;
      CSS.supports = (...args: string[]) => args[0] !== 'field-sizing' && supports(...args);
      addEventListener('DOMContentLoaded', () =>
        document.head.append(
          Object.assign(document.createElement('style'), {
            textContent: 'textarea { field-sizing: fixed !important }',
          }),
        ),
      );
    });
    await page.goto('/');
    await expect(page.locator('#options button').first()).toBeAttached(); // the app waits for legacy.js
    expect(outside.requested('/legacy.js')).toBe(1);
    const oneLine = (await searchBox(page).boundingBox())?.height ?? 0;
    await searchBox(page).fill('a long search that keeps going '.repeat(8));
    expect((await searchBox(page).boundingBox())?.height).toBeGreaterThan(oneLine * 1.5);
    await page.getByRole('button', { name: 'Clear' }).click(); // empties the box from a script
    expect((await searchBox(page).boundingBox())?.height).toBe(oneLine);
  });

  test('a current browser does NOT fetch legacy.js', async ({ page, outside }) => {
    await page.goto('/');
    await expect(page.locator('#options button').first()).toBeAttached();
    expect(outside.requested('/legacy.js')).toBe(0);
  });
});
