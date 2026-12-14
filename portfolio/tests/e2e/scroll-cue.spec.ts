import { test, expect } from '@playwright/test';

// Tables and code blocks that are wider than the screen fade the edge that has more content, and the cue
// follows the scroll position. Without it, a clipped table looks like a complete one.
for (const sel of ['.table-scroll', 'pre']) {
  test(`${sel} shows which edge has more content while it scrolls`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('/notebook/metar-rounding/', { waitUntil: 'networkidle' });
    const box = page.locator(`.notebook-prose ${sel}[tabindex]`).first();
    await box.scrollIntoViewIfNeeded();
    const mask = () => box.evaluate((e) => getComputedStyle(e).maskImage);
    const setLeft = (x: number | 'max') => box.evaluate((e, v) => { e.scrollLeft = v === 'max' ? e.scrollWidth : v; }, x);

    await expect(box).toHaveAttribute('data-more', 'end');
    expect(await mask()).not.toBe('none');
    await setLeft(40);
    await expect(box).toHaveAttribute('data-more', 'both');
    expect(await mask()).not.toBe('none');
    await setLeft('max');
    await expect(box).toHaveAttribute('data-more', 'start');
    expect(await mask()).not.toBe('none');
  });
}

test('a box that fits has no cue, and a focused scrolling box keeps its outline inside', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/notebook/metar-rounding/', { waitUntil: 'networkidle' });
  const wrong = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.notebook-prose .table-scroll, .notebook-prose pre')]
      .filter((e) => e.scrollWidth <= e.clientWidth && (e.dataset.more !== '' || getComputedStyle(e).maskImage !== 'none'))
      .map((e) => e.tagName.toLowerCase()),
  );
  expect(wrong).toEqual([]);

  await page.setViewportSize({ width: 375, height: 800 });
  const box = page.locator('.notebook-prose .table-scroll[tabindex]').first();
  await box.focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  expect(await box.evaluate((e) => getComputedStyle(e).outlineOffset)).toBe('-2px');
});
