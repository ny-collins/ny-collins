import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Checks taken from the 12 Dec 2026 frontend audit. Each one failed on the page as it was, then passed after the fix.
const PAGES = [
  ['home', '/'],
  ['ieee-754', '/notebook/ieee-754/'],
  ['metar-rounding', '/notebook/metar-rounding/'],
  ['projects', '/projects/'],
  ['notebook', '/notebook/'],
  ['404', '/404.html'],
] as const;
const WCAG22 = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

type Stop = { name: string; top: number; headerBottom: number; outlineStyle: string; outlineWidth: string };

/** Presses Tab (or Shift+Tab) through the page and describes each element that receives focus. */
async function walk(page: Page, key: 'Tab' | 'Shift+Tab', max = 80): Promise<Stop[]> {
  await page.evaluate((k) => {
    window.scrollTo(0, k === 'Tab' ? 0 : document.body.scrollHeight);
    (document.activeElement as HTMLElement | null)?.blur();
  }, key);
  if (key === 'Shift+Tab') await page.keyboard.press('Shift+Tab');
  const stops: Stop[] = [];
  for (let i = 0; i < max; i++) {
    if (key === 'Tab' || i > 0) await page.keyboard.press(key);
    const stop = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const header = document.querySelector('header');
      const cs = getComputedStyle(el);
      return {
        name: `${el.tagName.toLowerCase()} ${(el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)}`,
        top: Math.round(el.getBoundingClientRect().top),
        headerBottom: header ? Math.round(header.getBoundingClientRect().bottom) : 0,
        outlineStyle: cs.outlineStyle,
        outlineWidth: cs.outlineWidth,
      };
    });
    if (!stop) break;
    if (stops.length > 1 && stops[0].name === stop.name) break;
    stops.push(stop);
  }
  return stops;
}

for (const [name, path] of PAGES) {
  test.describe(`frontend quality: ${name}`, () => {
    for (const width of [320, 375, 1280]) {
      test(`does not scroll sideways at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path);
        const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(extra).toBeLessThanOrEqual(0);
      });
    }

    for (const width of [375, 1280]) {
      test(`axe finds nothing at ${width}px (WCAG 2.2 AA and best practice)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path);
        const results = await new AxeBuilder({ page }).withTags(WCAG22).analyze();
        expect(results.violations.map((v) => `${v.id}: ${v.nodes[0].target.join(' ')}`)).toEqual([]);
      });
    }

    test('every focused element shows an outline, which Windows High Contrast keeps', async ({ page }) => {
      await page.goto(path);
      const stops = await walk(page, 'Tab');
      expect(stops.length).toBeGreaterThan(0);
      const bad = stops.filter((s) => s.outlineStyle === 'none' || s.outlineWidth === '0px').map((s) => s.name);
      expect(bad).toEqual([]);
    });

    test('tabbing backwards never leaves the focused element under the sticky header', async ({ page }) => {
      await page.goto(path);
      const stops = await walk(page, 'Shift+Tab');
      const hidden = stops.filter((s) => s.top < s.headerBottom).map((s) => `${s.name} (top ${s.top}px)`);
      expect(hidden).toEqual([]);
    });
  });
}
