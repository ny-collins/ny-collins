import { test, expect } from '@playwright/test';

// Notebook cards on the home page: a dated entry, not a status badge, and a link named by the entry's title
// instead of by the whole card's text.
const entries = [
  { id: 'metar-rounding', title: 'Rounding Noise in METAR Temperatures', date: '2026-12-01', shown: '1 Dec 2026' },
  { id: 'ieee-754', title: 'Floating Point Internals', date: '2026-02-10', shown: '10 Feb 2026' },
];

test('notebook cards show the entry date, newest first', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Active', { exact: true })).toHaveCount(0);
  const times = page.locator('article:has(a[data-notebook]) time');
  await expect(times).toHaveCount(entries.length);
  for (const [i, e] of entries.entries()) {
    await expect(times.nth(i)).toHaveAttribute('datetime', e.date);
    await expect(times.nth(i)).toHaveText(e.shown);
  }
});

test('each notebook card is one link named by the title, covering the card', async ({ page }) => {
  await page.goto('/');
  for (const e of entries) {
    const link = page.getByRole('link', { name: e.title, exact: true });
    await expect(link).toHaveAttribute('href', `/notebook/${e.id}/`);
    // The link's clickable area is the whole card, so a click on the card's far corner follows it.
    const card = page.locator(`article:has(a[data-notebook="${e.id}"])`);
    await card.scrollIntoViewIfNeeded();
    const box = (await card.boundingBox())!;
    await page.mouse.click(box.x + box.width - 4, box.y + box.height - 4);
    await expect(page).toHaveURL(new RegExp(`/notebook/${e.id}/$`));
    await page.goBack();
  }
});

test('keyboard focus on a card outlines the whole card', async ({ page }) => {
  await page.goto('/');
  const link = page.locator('a[data-notebook]').first();
  await link.focus();
  const outline = await link.evaluate((a) => getComputedStyle(a.closest('article')!).outlineStyle);
  expect(outline).toBe('solid');
});
