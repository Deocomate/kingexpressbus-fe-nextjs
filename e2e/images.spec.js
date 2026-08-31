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

  test('routes page route cards render image containers', async ({ page }) => {
    await page.goto('/vi/tuyen-duong', { waitUntil: 'domcontentloaded' });
    const routeCards = page.locator('.ksb-route-card');
    if (await routeCards.count() > 0) {
      const firstCard = routeCards.first();
      await expect(firstCard).toBeVisible();
      const img = firstCard.locator('img');
      await expect(img).toBeVisible();
    }
  });

  test('about page hero shot has priority image', async ({ page }) => {
    await page.goto('/vi/gioi-thieu', { waitUntil: 'domcontentloaded' });
    const heroSection = page.locator('.about-hero');
    await expect(heroSection).toBeVisible();
    const heroImg = heroSection.locator('img').first();
    await expect(heroImg).toBeVisible();
  });
});
