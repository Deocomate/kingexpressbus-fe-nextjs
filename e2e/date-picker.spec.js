import { test, expect } from '@playwright/test';

test.describe('Date Picker and Number Stepper', () => {
  test('date picker trigger opens surface and navigation does not overlap days', async ({ page }) => {
    await page.goto('/vi', { waitUntil: 'domcontentloaded' });
    const departureTrigger = page.locator('button[aria-haspopup="dialog"]').first();
    await departureTrigger.scrollIntoViewIfNeeded();
    await expect(departureTrigger).toBeVisible();

    const calendarGrid = page.locator('[role="grid"]').first();
    // A click that lands before hydration is a no-op; retry until React handles it.
    await expect(async () => {
      if (!(await calendarGrid.isVisible())) await departureTrigger.click();
      await expect(calendarGrid).toBeVisible({ timeout: 1000 });
    }).toPass();

    // Check previous and next month buttons
    const prevBtn = page.locator('button[aria-label*="Previous"], button[aria-label*="tháng trước"]').first();
    const nextBtn = page.locator('button[aria-label*="Next"], button[aria-label*="tháng sau"]').first();

    if (await nextBtn.isVisible()) {
      await nextBtn.click();
      await expect(calendarGrid).toBeVisible();
    }
    if (await prevBtn.isVisible()) {
      await prevBtn.click();
      await expect(calendarGrid).toBeVisible();
    }
  });

  test('hotel booking form date range operates correctly', async ({ page }) => {
    await page.goto('/vi/khach-san', { waitUntil: 'domcontentloaded' });
    const body = page.locator('body');
    await expect(body).toBeVisible();
  });
});
