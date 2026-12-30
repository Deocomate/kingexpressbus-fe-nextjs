import { test, expect } from '@playwright/test';
import { expectNoHorizontalOverflow } from './helpers/viewport-audit.js';

const ROUTES = [
  '/vi',
  '/vi/tuyen-duong',
  '/vi/tim-kiem',
  '/vi/khach-san',
  '/vi/tour',
  '/vi/gioi-thieu',
  '/vi/lien-he',
  '/vi/dang-nhap',
  '/vi/dang-ky',
  '/vi/bus-pictures',
  '/en',
  '/en/bus-pictures',
  '/en/tuyen-duong'
];


for (const route of ROUTES) {
  test(`smoke check route: ${route}`, async ({ page }) => {
    const errors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
    expect(response?.status()).toBeLessThan(400);

    await page.waitForTimeout(300);
    await expectNoHorizontalOverflow(page);
  });
}
