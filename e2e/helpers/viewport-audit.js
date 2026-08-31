import { expect } from '@playwright/test';

/**
 * Asserts document does not scroll horizontally.
 */
export async function expectNoHorizontalOverflow(page) {
  const result = await page.evaluate(() => {
    const doc = document.documentElement;
    const body = document.body;
    const scrollWidth = Math.max(doc.scrollWidth, body ? body.scrollWidth : 0);
    const clientWidth = doc.clientWidth;
    return {
      scrollWidth,
      clientWidth,
      overflow: scrollWidth > clientWidth + 1,
    };
  });
  expect(result.overflow, `Page has horizontal overflow: scrollWidth=${result.scrollWidth}, clientWidth=${result.clientWidth}`).toBe(false);
}

/**
 * Asserts interactive elements meet minimum 44x44px target or bounding area.
 */
export async function expectTouchTargets(page, selector = 'a, button, [role=button], input, select') {
  const violations = await page.evaluate((sel) => {
    const elements = Array.from(document.querySelectorAll(sel));
    const bad = [];
    for (const el of elements) {
      if (!el.offsetParent && el.offsetWidth === 0 && el.offsetHeight === 0) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue;

      if (rect.width < 43.5 || rect.height < 43.5) {
        bad.push({
          tag: el.tagName,
          className: el.className,
          text: (el.textContent || '').trim().slice(0, 30),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
    }
    return bad;
  }, selector);

  return violations;
}

/**
 * Asserts locator element is within visible viewport bounds.
 */
export async function expectInViewport(page, locator) {
  const box = await locator.boundingBox();
  expect(box, 'Element must have bounding box').not.toBeNull();
  const viewport = page.viewportSize();
  expect(viewport, 'Page must have viewport').not.toBeNull();
  if (box && viewport) {
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
  }
}
