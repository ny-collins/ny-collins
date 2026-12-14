import { test, expect } from '@playwright/test';

// Fonts are files this site serves itself. These checks failed on 13 Dec 2026, before the typefaces were added.
type Face = { family: string; weight: string; style: string; status: string };

async function loadedFaces(page: import('@playwright/test').Page): Promise<Face[]> {
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate(() =>
    [...document.fonts].map((f) => ({ family: f.family.replace(/["']/g, ''), weight: f.weight, style: f.style, status: f.status })),
  );
}

test.describe('fonts', () => {
  for (const path of ['/', '/notebook/metar-rounding/']) {
    test(`${path}: every request stays on this origin`, async ({ page, baseURL }) => {
      const origin = new URL(baseURL!).origin;
      const foreign: string[] = [];
      page.on('request', (r) => {
        const u = new URL(r.url());
        if (u.protocol.startsWith('http') && u.origin !== origin) foreign.push(r.url());
      });
      await page.goto(path, { waitUntil: 'networkidle' });
      expect(foreign).toEqual([]);
    });
  }

  test('the interface uses a real bold of the monospace face, not a synthesised one', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const faces = await loadedFaces(page);
    const bold = faces.filter((f) => /JetBrains Mono/.test(f.family) && f.weight === '700' && f.status === 'loaded');
    expect(bold.length).toBeGreaterThan(0);
  });

  test('notebook prose is set in the serif and the serif file is loaded', async ({ page }) => {
    await page.goto('/notebook/metar-rounding/', { waitUntil: 'networkidle' });
    const family = await page.evaluate(() => getComputedStyle(document.querySelector('.notebook-prose p')!).fontFamily);
    expect(family).toMatch(/Source Serif/);
    const faces = await loadedFaces(page);
    expect(faces.some((f) => /Source Serif/.test(f.family) && f.status === 'loaded')).toBe(true);
  });
});
