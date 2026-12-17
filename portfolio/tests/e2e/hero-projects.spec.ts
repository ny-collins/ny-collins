import { test, expect } from '@playwright/test';

test.describe('Hero', () => {
  test('puts the name in the h1, with the role and the tagline under it', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toHaveText('Collins Mwangi');
    await expect(page.getByText('Data Science student, University of Nairobi', { exact: true })).toBeVisible();
    await expect(page.getByText('Learning how things work, from the fundamentals up.', { exact: true })).toBeVisible();
  });

  test('shows the mark as a decorative image that actually loads', async ({ page }) => {
    await page.goto('/');
    const mark = page.locator('img[src="/mark-192.png"]');
    await expect(mark).toHaveAttribute('alt', '');
    await expect.poll(() => mark.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  });

  test('spells the initials in ASCII bits, hidden from assistive technology, with a caption that says so', async ({ page }) => {
    await page.goto('/');
    const row = page.getByTestId('initials-bits');
    await expect(row).toHaveAttribute('aria-hidden', 'true');
    const bits = await row.locator('[data-bit]').evaluateAll((els) => els.map((e) => e.getAttribute('data-bit')).join(''));
    expect(bits).toBe('0110001101101101');
    await expect(page.getByTestId('initials-caption')).toContainText('0x63 0x6D');
  });
});

test.describe('Home page projects', () => {
  test('shows the four featured projects and says how many there are in all', async ({ page }) => {
    await page.goto('/');
    const ids = await page.locator('#projects article[data-project]').evaluateAll((els) => els.map((e) => e.getAttribute('data-project')));
    expect(ids).toEqual(['tabiri', 'coweekjv', 'geodrome', 'techbros']);
    await expect(page.getByTestId('projects-count')).toContainText('Showing 4 of 8');
    await expect(page.getByRole('link', { name: 'All 8 projects', exact: true })).toHaveAttribute('href', '/projects/');
  });

  test('previews the next project with a fade that is not read out and cannot be focused', async ({ page }) => {
    await page.goto('/');
    const peek = page.getByTestId('projects-peek');
    await expect(peek).toBeVisible();
    await expect(peek).toHaveAttribute('aria-hidden', 'true');
    expect(await peek.locator('a, button, input, [tabindex]').count()).toBe(0);
    const mask = await peek.evaluate((el) => getComputedStyle(el).maskImage || getComputedStyle(el).webkitMaskImage);
    expect(mask).toContain('linear-gradient');
    await expect(page.getByRole('link', { name: 'See all 8 projects', exact: true })).toHaveAttribute('href', '/projects/');
  });

  test('keeps the link to the full list at least 44px tall', async ({ page }) => {
    await page.goto('/');
    for (const name of ['All 8 projects', 'See all 8 projects']) {
      const link = page.getByRole('link', { name, exact: true });
      await link.scrollIntoViewIfNeeded();
      expect((await link.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
  });
});

test.describe('Projects page', () => {
  test('lists every project grouped by status and labels each card', async ({ page }) => {
    await page.goto('/projects/');
    await expect(page.locator('h1')).toHaveText('Projects');
    await expect(page.locator('article[data-project]')).toHaveCount(8);
    await expect(page.locator('[data-group="live"] article')).toHaveCount(6);
    await expect(page.locator('[data-group="tool"] article')).toHaveCount(1);
    await expect(page.locator('[data-group="archived"] article')).toHaveCount(1);
    await expect(page.locator('[data-project="waste2build"]')).toContainText('Archived');
    await expect(page.locator('[data-project="coweekjv"] a[href="https://coweekjv.pages.dev"]')).toBeVisible();
    await expect(page.locator('[data-project="tabiri"] a[href="https://tabiri.ny-collins.workers.dev"]')).toBeVisible();
    await expect(page.locator('[data-project="kenyapool"]')).toHaveCount(0);
  });

  test('links back to the home page and has its own title and canonical URL', async ({ page }) => {
    await page.goto('/projects/');
    await expect(page.getByRole('link', { name: 'Home', exact: true })).toHaveAttribute('href', '/');
    await expect(page).toHaveTitle('Projects | Collins Mwangi');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/projects\/$/);
  });

  test('is in the sitemap', async ({ request }) => {
    const res = await request.get('/sitemap-0.xml');
    expect(res.status()).toBe(200);
    expect(await res.text()).toContain('/projects/');
  });
});

test.describe('Icons', () => {
  test('every icon the head names, and the manifest and its icons, can be fetched', async ({ page, request }) => {
    await page.goto('/');
    const hrefs = await page.locator('link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
    expect(hrefs.sort()).toEqual(['/apple-touch-icon.png', '/favicon-16x16.png', '/favicon-32x32.png', '/favicon.ico', '/site.webmanifest']);
    for (const href of hrefs) {
      const res = await request.get(href!);
      expect(res.status(), href!).toBe(200);
    }
    const manifest = await (await request.get('/site.webmanifest')).json();
    expect(manifest.name).toBe('Collins Mwangi');
    for (const icon of manifest.icons) expect((await request.get(icon.src)).status(), icon.src).toBe(200);
  });
});
