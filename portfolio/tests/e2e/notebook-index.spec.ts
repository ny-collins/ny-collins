import { test, expect } from '@playwright/test';
import { HOME_COUNT } from '../../src/lib/notebook';

// Counts are read from the pages themselves, so adding an entry does not break these tests.
async function entryCount(page: import('@playwright/test').Page) {
  await page.goto('/notebook/');
  return page.locator('article a[data-notebook]').count();
}

test.describe('Notebook page', () => {
  test('lists every entry once, newest first, under a heading for its year', async ({ page }) => {
    const n = await entryCount(page);
    expect(n).toBeGreaterThan(0);
    await expect(page.locator('h1')).toHaveText('Notebook');
    const dates = await page.locator('article time').evaluateAll((els) => els.map((e) => e.getAttribute('datetime')!));
    expect(dates).toHaveLength(n);
    expect([...dates].sort().reverse()).toEqual(dates);
    const ids = await page.locator('a[data-notebook]').evaluateAll((els) => els.map((e) => e.getAttribute('data-notebook')));
    expect(new Set(ids).size).toBe(n);
    for (const year of new Set(dates.map((d) => d.slice(0, 4)))) {
      await expect(page.getByRole('heading', { level: 2, name: year, exact: true })).toBeVisible();
    }
  });

  test('says how many entries there are, and has its own title and canonical URL', async ({ page }) => {
    const n = await entryCount(page);
    await expect(page.getByTestId('notebook-count')).toContainText(`${n} notebook ${n === 1 ? 'entry' : 'entries'}`);
    await expect(page).toHaveTitle('Notebook | Collins Mwangi');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/notebook\/$/);
  });

  test('links back to the home page, and an entry links back to the notebook', async ({ page }) => {
    await page.goto('/notebook/');
    await expect(page.getByRole('link', { name: 'Home', exact: true })).toHaveAttribute('href', '/');
    await page.locator('a[data-notebook]').first().click();
    await page.click('text=cd ..');
    await expect(page).toHaveURL(/\/notebook\/$/);
  });

  test('is in the sitemap', async ({ request }) => {
    const res = await request.get('/sitemap-0.xml');
    expect(res.status()).toBe(200);
    expect(await res.text()).toContain('/notebook/</loc>');
  });
});

test.describe('Home page notebook', () => {
  test('shows the newest few entries and links to the full list', async ({ page }) => {
    const n = await entryCount(page);
    await page.goto('/');
    await expect(page.locator('#notebook article')).toHaveCount(Math.min(HOME_COUNT, n));
    const label = `${n} notebook ${n === 1 ? 'entry' : 'entries'}`;
    await expect(page.getByRole('link', { name: `All ${label}`, exact: true })).toHaveAttribute('href', '/notebook/');
  });

  test('previews the next entry only when there is one, faded, not read out and not focusable', async ({ page }) => {
    const n = await entryCount(page);
    await page.goto('/');
    const peek = page.getByTestId('notebook-peek');
    if (n <= HOME_COUNT) {
      await expect(peek).toHaveCount(0);
      return;
    }
    await expect(peek).toBeVisible();
    await expect(peek).toHaveAttribute('aria-hidden', 'true');
    expect(await peek.locator('a, button, input, [tabindex]').count()).toBe(0);
    await expect(page.getByRole('link', { name: `See all ${n} notebook entries`, exact: true })).toHaveAttribute('href', '/notebook/');
  });

  test('keeps the link to the full list at least 44px tall', async ({ page }) => {
    const n = await entryCount(page);
    await page.goto('/');
    const link = page.getByRole('link', { name: `All ${n} notebook ${n === 1 ? 'entry' : 'entries'}`, exact: true });
    await link.scrollIntoViewIfNeeded();
    expect((await link.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
  });
});
