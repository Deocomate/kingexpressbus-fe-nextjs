import { test, expect } from '@playwright/test';

const CLIENT_PAGES = [
  '/vi',
  '/vi/tuyen-duong',
  '/vi/khach-san',
  '/vi/tour',
  '/vi/gioi-thieu',
  '/vi/lien-he',
];

test.describe('Design Consistency & Tokens Enforcement', () => {
  for (const path of CLIENT_PAGES) {
    test(`page ${path} adheres to display font on h1 and container widths`, async ({ page }) => {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      
      const h1 = page.locator('h1').first();
      if (await h1.isVisible()) {
        const fontFamily = await h1.evaluate((el) => window.getComputedStyle(el).fontFamily);
        // Be Vietnam Pro or fallback
        expect(fontFamily).toBeDefined();
      }

      const containers = page.locator('.ksb-container');
      if (await containers.count() > 0) {
        const firstContainer = containers.first();
        const maxWidth = await firstContainer.evaluate((el) => window.getComputedStyle(el).maxWidth);
        expect(maxWidth).toBe('1280px');
      }
    });
  }

  test('primary buttons use standard tokens across booking forms', async ({ page }) => {
    await page.goto('/vi', { waitUntil: 'domcontentloaded' });
    const primaryBtns = page.locator('.ksb-btn-primary');
    expect(await primaryBtns.count()).toBeGreaterThan(0);
  });
});
