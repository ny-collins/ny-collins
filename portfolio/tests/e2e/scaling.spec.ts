import { test, expect } from '@playwright/test';

// WCAG 1.4.4 (Resize Text): text must scale when the reader raises the browser's default font size, which
// changes the root font size. Text set in px ignores that, so each element's size is measured at the normal
// root size and again at 200%, and every one of them has to roughly double.
const pages = ['/', '/projects/', '/notebook/ieee-754/', '/notebook/metar-rounding/'];

for (const path of pages) {
  test(`all text scales with the root font size on ${path}`, async ({ page }) => {
    await page.goto(path, { waitUntil: 'networkidle' });
    const fixed = await page.evaluate(() => {
      const els = [...document.body.querySelectorAll('*')].filter(
        (el) =>
          !el.closest('svg, script, style') &&
          [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim() !== ''),
      );
      const size = (el: Element) => parseFloat(getComputedStyle(el).fontSize);
      const before = els.map(size);
      document.documentElement.style.fontSize = '200%';
      // `transition: all` (the bit cells have it) animates font-size when the root changes, so the computed
      // value is still the old one when read straight away. Finish the running transitions before measuring.
      // (An injected <style> would be blocked by the site's CSP in the Pages run; this is not.)
      document.getAnimations().forEach((a) => a.finish());
      return els
        .map((el, i) => ({ el: el.tagName.toLowerCase() + '.' + String(el.className).slice(0, 60), before: before[i], after: size(el) }))
        .filter((r) => r.after < r.before * 1.9);
    });
    expect(fixed).toEqual([]);
  });
}

test('nothing overflows sideways at 320px with a 200% root font size', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const path of pages) {
    await page.goto(path, { waitUntil: 'networkidle' });
    const result = await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%';
      const d = document.documentElement;
      const offenders = [...document.body.querySelectorAll('*')]
        .filter((el) => !el.parentElement!.closest('.table-scroll, pre, svg, script, style'))
        .map((el) => ({ el: el.tagName.toLowerCase() + '.' + String(el.className).slice(0, 70), right: Math.round(el.getBoundingClientRect().right), width: Math.round(el.getBoundingClientRect().width) }))
        .filter((r) => r.right > d.clientWidth + 1)
        .slice(0, 12);
      // Text can run past a box without making the box wider (one long word in a fixed-width heading), so
      // also list any element whose own content is wider than it is.
      const spill = [...document.body.querySelectorAll('*')]
        .filter((el) => !el.closest('.table-scroll, pre, svg') && getComputedStyle(el).overflowX === 'visible' && el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0)
        .map((el) => el.tagName.toLowerCase() + '.' + String(el.className).slice(0, 50))
        .slice(0, 12);
      return { over: d.scrollWidth - d.clientWidth, offenders, spill };
    });
    expect(result, path).toEqual({ over: 0, offenders: [], spill: [] });
  }
});
