import { test, expect } from '@playwright/test';

// The 32 bits as a screen-reader and keyboard user meets them: state in aria-pressed (not in the name), one
// spoken announcement per change, one tab stop with arrow-key movement, and a value box that offers a full keyboard.
const bit = (page: import('@playwright/test').Page, label: string) => page.locator(`button[aria-label="${label}"]`);

test.beforeEach(async ({ page }) => {
  await page.goto('/notebook/ieee-754/', { waitUntil: 'networkidle' });
  await page.locator('input#float-input').waitFor();
  // The island is server-rendered first; wait until Svelte has hydrated it, or clicks would do nothing.
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
});

test('a bit is a toggle button: state in aria-pressed, name unchanged', async ({ page }) => {
  const sign = bit(page, 'Sign bit (bit 31)');
  await expect(sign).toHaveAttribute('aria-pressed', 'false'); // 0.1 is positive
  await sign.click();
  await expect(sign).toHaveAttribute('aria-pressed', 'true');
  await expect(sign).toHaveAttribute('aria-label', 'Sign bit (bit 31)');
});

test('exactly one status region, silent at first, then one sentence per change', async ({ page }) => {
  const status = page.getByRole('status');
  await expect(status).toHaveCount(1);
  await expect(status).toHaveText('');
  await bit(page, 'Sign bit (bit 31)').click();
  await expect(status).toHaveText(/^Negative\. Stored value -0\.1\d+\. Hex 0xBDCCCCCD\.$/);
  await page.click('button:has-text("+∞")');
  await expect(status).toHaveText('Positive. Stored value Infinity. Hex 0x7F800000.');
});

test('a typed value is announced when it is committed, not on every keystroke', async ({ page }) => {
  const input = page.locator('input#float-input');
  const status = page.getByRole('status');
  await input.fill('42');
  await expect(status).toHaveText('');
  await input.press('Tab');
  await expect(status).toHaveText('Positive. Stored value 42. Hex 0x42280000.');
});

test('the 32 bits are one tab stop, moved with the arrow keys', async ({ page }) => {
  const stops = page.locator('button[aria-label*="(bit "]');
  await expect(stops).toHaveCount(32);
  await expect(page.locator('button[aria-label*="(bit "][tabindex="0"]')).toHaveCount(1);

  const sign = bit(page, 'Sign bit (bit 31)');
  await sign.focus();
  await page.keyboard.press('ArrowRight');
  await expect(bit(page, 'Exponent bit (bit 30)')).toBeFocused();
  await page.keyboard.press('End');
  await expect(bit(page, 'Fraction bit (bit 0)')).toBeFocused();
  await page.keyboard.press('ArrowRight'); // no wrap past the last bit
  await expect(bit(page, 'Fraction bit (bit 0)')).toBeFocused();
  await page.keyboard.press('Home');
  await expect(sign).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(sign).toBeFocused();

  // The tab stop follows focus, and Tab leaves the group instead of visiting the other 31 bits.
  await bit(page, 'Exponent bit (bit 26)').click();
  await expect(bit(page, 'Exponent bit (bit 26)')).toHaveAttribute('tabindex', '0');
  await expect(sign).toHaveAttribute('tabindex', '-1');
  await page.keyboard.press('Tab');
  const label = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '');
  expect(label).not.toContain('(bit ');
});

test('Space and Enter flip the focused bit', async ({ page }) => {
  const frac = bit(page, 'Fraction bit (bit 0)');
  await frac.focus();
  const before = await frac.getAttribute('aria-pressed');
  await page.keyboard.press('Space');
  await expect(frac).not.toHaveAttribute('aria-pressed', before!);
  await page.keyboard.press('Enter');
  await expect(frac).toHaveAttribute('aria-pressed', before!);
});

test('the value box does not restrict the on-screen keyboard to digits', async ({ page }) => {
  // inputmode="decimal" offers digits and a separator only, so a phone user could not type -, e, NaN or Infinity.
  await expect(page.locator('input#float-input')).not.toHaveAttribute('inputmode', /.+/);
});

test('the digit is still shown on each bit, and follows the state', async ({ page }) => {
  const sign = bit(page, 'Sign bit (bit 31)');
  const shown = () => sign.evaluate((e) => getComputedStyle(e, '::before').content);
  expect(await shown()).toBe('"0"');
  await sign.click();
  expect(await shown()).toBe('"1"');
});
