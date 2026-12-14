import { test, expect } from '@playwright/test';

// Taken from the 13 Dec 2026 screenshots: footer text ran to the screen edge at 320px, and JetBrains Mono's
// ligatures turned `**` and `->` in the notebook's code into joined symbols, which hides what was typed.
test('footer text keeps a margin of at least 8px at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/', { waitUntil: 'networkidle' });
  const boxes = await page.evaluate(() =>
    [...document.querySelectorAll('footer p')].map((p) => {
      const range = document.createRange();
      range.selectNodeContents(p);
      const b = range.getBoundingClientRect();
      return { left: b.left, right: b.right };
    }),
  );
  expect(boxes.length).toBeGreaterThan(0);
  for (const b of boxes) {
    expect(b.left).toBeGreaterThanOrEqual(8);
    expect(b.right).toBeLessThanOrEqual(312);
  }
});

test('code in the notebook is shown without ligatures', async ({ page }) => {
  const read = (selectors: string[]) =>
    page.evaluate(
      (sels) => sels.map((s) => getComputedStyle(document.querySelector('.notebook-prose ' + s)!).fontVariantLigatures),
      selectors,
    );
  await page.goto('/notebook/metar-rounding/', { waitUntil: 'networkidle' });
  expect(await read(['pre code', 'table'])).toEqual(['none', 'none']);
  await page.goto('/notebook/ieee-754/', { waitUntil: 'networkidle' });
  expect(await read(['p code'])).toEqual(['none']);
});
