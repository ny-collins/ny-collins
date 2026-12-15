import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Portfolio Homepage', () => {
  test('page loads and displays main content', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Learning how things work');
    await expect(page.locator('h2:has-text("Projects")')).toBeVisible();
    await expect(page.locator('article[data-project]')).toHaveCount(8);
  });

  test('groups projects by status and labels each card', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-group="live"] article')).toHaveCount(6);
    await expect(page.locator('[data-group="tool"] article')).toHaveCount(1);
    await expect(page.locator('[data-group="archived"] article')).toHaveCount(1);
    await expect(page.locator('[data-project="waste2build"]')).toContainText('Archived');
    await expect(page.locator('[data-project="coweekjv"] a[href="https://coweekjv.pages.dev"]')).toBeVisible();
    await expect(page.locator('[data-project="tabiri"] a[href="https://tabiri.ny-collins.workers.dev"]')).toBeVisible();
    await expect(page.locator('[data-project="kenyapool"]')).toHaveCount(0);
  });

  test('says once, outside the project cards, that the apps were built with an AI assistant', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('how-i-work')).toContainText('AI coding assistant');
    await expect(page.locator('#projects')).not.toContainText('AI coding assistant');
  });

  test('shows the background timeline', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#background li[data-background]')).toHaveCount(3);
    await expect(page.locator('#background')).toContainText('University of Nairobi');
  });

  test('all external links open in new tab with proper security', async ({ page }) => {
    await page.goto('/');
    const projectLinks = page.locator('a[target="_blank"]');
    const count = await projectLinks.count();

    for (let i = 0; i < count; i++) {
      const link = projectLinks.nth(i);
      const rel = await link.getAttribute('rel');
      expect(rel).toContain('noopener');
      expect(rel).toContain('noreferrer');
    }
  });

  test('keyboard navigation works', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => document.activeElement?.tagName);
    expect(focused).toBeTruthy();
  });

  test('contact email link works', async ({ page }) => {
    await page.goto('/');

    const emailLink = page.locator('a[href^="mailto:"]');
    await expect(emailLink).toBeVisible();
    await expect(emailLink).toHaveAttribute('href', 'mailto:mwangicollins391@gmail.com');
  });

  test('does not claim availability', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText(/available for collaboration/i)).toHaveCount(0);
  });

  test('contact section prints the address as the link text and links to GitHub and X', async ({ page }) => {
    await page.goto('/');
    const contact = page.getByTestId('contact');
    await expect(contact.getByRole('heading', { name: 'Get in touch' })).toBeVisible();
    await expect(contact.getByRole('link', { name: 'mwangicollins391@gmail.com' })).toHaveAttribute('href', 'mailto:mwangicollins391@gmail.com');
    await expect(contact.getByRole('link', { name: /github\.com\/ny-collins/ })).toHaveAttribute('href', 'https://github.com/ny-collins');
    await expect(contact.getByRole('link', { name: /x\.com\/CollinsMwa206/ })).toHaveAttribute('href', 'https://x.com/CollinsMwa206');
  });

  test('contact links are at least 44px tall', async ({ page }) => {
    await page.goto('/');
    const links = page.getByTestId('contact').getByRole('link');
    await expect(links).toHaveCount(3);
    for (const link of await links.all()) {
      await link.scrollIntoViewIfNeeded();
      const box = await link.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
  });
});

test.describe('Accessibility', () => {
  test('should not have automatic accessibility violations', async ({ page }) => {
    await page.goto('/');
    const accessibilityScanResults = await new AxeBuilder({ page }).analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('focus indicators are visible', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const focusedElement = page.locator(':focus');
    await expect(focusedElement).toBeVisible();
  });
});

test.describe('Performance Checks', () => {
  test('page title is correct', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Collins Mwangi/);
  });

  test('no console errors on page load', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    await page.goto('/');
    expect(errors).toEqual([]);
  });
});
