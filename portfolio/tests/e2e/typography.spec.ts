import { test, expect } from '@playwright/test';

// Reading text is at least 16px, and a line holds 55 to 80 characters (measured on the longest paragraph at 1280px).
for (const [name, path] of [['ieee-754', '/notebook/ieee-754/'], ['metar-rounding', '/notebook/metar-rounding/']] as const) {
  test(`${name}: body text is at least 16px and a line holds 55 to 80 characters`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(path, { waitUntil: 'networkidle' });
    const m = await page.evaluate(async () => {
      await document.fonts.ready;
      const paragraphs = [...document.querySelectorAll<HTMLElement>('.notebook-prose > p')];
      const p = paragraphs.sort((a, b) => b.textContent!.length - a.textContent!.length)[0];
      const cs = getComputedStyle(p);
      const probe = document.createElement('span');
      probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
      probe.style.font = cs.font;
      probe.textContent = p.textContent!.slice(0, 300);
      document.body.appendChild(probe);
      const avg = probe.getBoundingClientRect().width / probe.textContent!.length;
      probe.remove();
      return { size: parseFloat(cs.fontSize), chars: p.clientWidth / avg };
    });
    expect(m.size).toBeGreaterThanOrEqual(16);
    expect(m.chars).toBeGreaterThanOrEqual(55);
    expect(m.chars).toBeLessThanOrEqual(80);
  });
}
