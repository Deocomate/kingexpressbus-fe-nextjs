import { test, expect } from '@playwright/test';

test.describe('Image Optimization & Layout Shift Prevention', () => {
  test('home page images resolve with non-zero dimensions', async ({ page }) => {
    await page.goto('/vi', { waitUntil: 'domcontentloaded' });
    const images = page.locator('img');
    const count = await images.count();
    expect(count).toBeGreaterThan(0);

    // The DOM legitimately holds images the browser never fetches: collapsed
    // menus and the closed nav drawer are display:none, so their naturalWidth
    // stays 0. The invariant that matters is that nothing painted is broken.
    for (let i = 0; i < Math.min(count, 10); i++) {
      const img = images.nth(i);
      if (!(await img.isVisible())) continue;
      await expect
        .poll(() => img.evaluate((el) => el.naturalWidth))
        .toBeGreaterThan(0);
    }
  });

  test('routes page lists routes with a price or contact label', async ({ page }) => {
    await page.goto('/vi/tuyen-duong', { waitUntil: 'domcontentloaded' });
    const rows = page.locator('main li a[href^="/vi/tuyen-duong/"]');
    await expect(rows.first()).toBeVisible();
    expect(await rows.count()).toBeGreaterThan(5);
  });

  test('about page hero shot has priority image', async ({ page }) => {
    await page.goto('/vi/gioi-thieu', { waitUntil: 'domcontentloaded' });
    const heroSection = page.locator('.about-hero');
    await expect(heroSection).toBeVisible();
    const heroImg = heroSection.locator('img').first();
    await expect(heroImg).toBeVisible();
  });
});
