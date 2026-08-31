import { test, expect } from '@playwright/test';

for (const projectName of ['mobile-360', 'mobile-390']) {
  test.describe(`Mobile Overlays and Drawers (${projectName})`, () => {
    test('mobile nav drawer opens and closes on Escape', async ({ page }) => {
      await page.goto('/vi', { waitUntil: 'domcontentloaded' });
      const menuBtn = page.locator('button[aria-controls="client-mobile-nav"]');
      if (await menuBtn.isVisible()) {
        await menuBtn.click();
        const drawer = page.locator('#client-mobile-nav');
        await expect(drawer).toBeVisible();

        // Escape closes drawer: it slides out and leaves the a11y tree
        await page.keyboard.press('Escape');
        await expect(drawer).toHaveAttribute('aria-hidden', 'true');
        await expect(drawer).toHaveClass(/translate-x-full/);
      }
    });
  });
}
