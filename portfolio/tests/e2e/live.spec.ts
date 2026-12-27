import { test, expect, type Page } from '@playwright/test';

// These checks only make sense on a deployed address, where Cloudflare sits in front of the files
// and can rewrite them. Local runs cannot see that. Run them after every deploy:
//   PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=ubuntu24.04-x64 E2E_BASE_URL=https://portfolio.ny-collins.workers.dev \
//     npx playwright test tests/e2e/live.spec.ts
// Without E2E_BASE_URL they skip themselves.
test.skip(!process.env.E2E_BASE_URL, 'Set E2E_BASE_URL to a deployed address to run the live checks.');

const PAGES = ['/', '/notebook/', '/notebook/ieee-754/', '/notebook/metar-rounding/'];

async function watch(page: Page) {
  const problems: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') problems.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => problems.push(`pageerror: ${err.message}`));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => {
      (window as any).__csp = (window as any).__csp ?? [];
      (window as any).__csp.push(`${e.violatedDirective} blocked ${e.blockedURI || 'inline'}`);
    });
  });
  return problems;
}

for (const url of PAGES) {
  test(`${url} is served without Cloudflare rewriting it`, async ({ page }) => {
    const res = await page.goto(url);
    expect(res?.headers()['cache-control'] ?? '').toContain('no-transform');

    // Every script on the page must come from the page's own origin. An injected analytics
    // script would come from another one.
    const origin = new URL(page.url()).origin;
    const sources = await page
      .locator('script[src]')
      .evaluateAll((els) => els.map((el) => (el as HTMLScriptElement).src));
    for (const src of sources) expect(new URL(src).origin, `script ${src}`).toBe(origin);
  });

  test(`no console errors or CSP violations on ${url}`, async ({ page }) => {
    const problems = await watch(page);
    await page.goto(url);
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => (window as any).__csp ?? [])).toEqual([]);
    expect(problems).toEqual([]);
  });
}

test('the HTML as received has a plain mailto: link, not Cloudflare\'s obfuscated one', async ({ page }) => {
  // Read the response body itself, not the page after scripts have run: Cloudflare's decoder
  // script turns the obfuscated link back into a mailto: link in the browser, which hides the rewrite.
  const res = await page.goto('/');
  const html = (await res?.text()) ?? '';
  expect(html).not.toContain('/cdn-cgi/l/email-protection');
  expect(html).toContain('href="mailto:mwangicollins391@gmail.com"');
});
