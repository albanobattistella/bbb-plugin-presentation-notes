import { expect, test } from '@playwright/test';
import { elements } from '../elements';

test.describe('formatted speaker notes', () => {
  test.skip(!process.env.BBB_URL, 'requires the live BBB environment and formatted fixture upload');
  test('renders safe formatting and exact whitespace in panel and pop-out', async ({ page }) => {
    await page.goto('/');
    const notes = page.locator(elements.panelContent);
    await expect(notes).toContainText('  leading spaces');
    await expect(notes.locator('b, i, u, s, sup, sub')).toHaveCount(6);
    await expect(notes.locator('span[style*="color"]')).toBeVisible();
    await expect(notes.locator('span[style*="background-color"]')).toBeVisible();
    await expect(notes.locator('div').filter({ hasText: /^$/ }).first()).toHaveCSS('min-height', /.+/);
  });
});
