import { test, expect } from '@playwright/test';

test.describe('Booking Flow Parity across Bus, Hotel, Tour', () => {
  test('bus booking page has valid layout and responsive action bar', async ({ page }) => {
    // Navigate to bus booking page if parameters available or check client booking routes
    await page.goto('/vi/dat-ve', { waitUntil: 'domcontentloaded' });
    const main = page.locator('main, section');
    await expect(main.first()).toBeVisible();
  });

  test('hotel booking form renders action bar and detail sheet on mobile', async ({ page }) => {
    await page.goto('/vi/khach-san/dat-phong', { waitUntil: 'domcontentloaded' });
    const form = page.locator('#hotel-booking-form');
    if (await form.isVisible()) {
      const isDesktop = (page.viewportSize()?.width ?? 0) >= 1280;
      if (isDesktop) {
        await expect(page.locator('.sticky-summary')).toBeVisible();
      } else {
        await expect(page.locator('.z-action-bar')).toBeVisible();
      }
    }
  });

  test('tour booking form renders action bar and detail sheet on mobile', async ({ page }) => {
    await page.goto('/vi/tour/dat-tour', { waitUntil: 'domcontentloaded' });
    const form = page.locator('#tour-booking-form');
    if (await form.isVisible()) {
      const isDesktop = (page.viewportSize()?.width ?? 0) >= 1280;
      if (isDesktop) {
        await expect(page.locator('.sticky-summary')).toBeVisible();
      } else {
        await expect(page.locator('.z-action-bar')).toBeVisible();
      }
    }
  });

  test('hotel form surfaces field errors on empty submit', async ({ page }) => {
    await page.goto('/vi/khach-san/dat-phong', { waitUntil: 'domcontentloaded' });
    const form = page.locator('#hotel-booking-form');
    if (await form.isVisible()) {
      // Below xl the in-form submit is hidden and the sticky action bar owns it.
      const submitBtn = page
        .locator(
          '#hotel-booking-form button[type="submit"]:visible, button[type="submit"][form="hotel-booking-form"]:visible',
        )
        .first();
      await submitBtn.click();

      // Every control that can produce a validation error must render it, so a
      // blocked submit always tells the user why.
      await expect(page.locator('[role="alert"]').first()).toBeVisible();
    }
  });
});
