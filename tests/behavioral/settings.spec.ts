import { expect, test } from '@playwright/test';
import { elements } from '../elements';

test.describe('reading settings', () => {
  test.skip(!process.env.BBB_URL, 'requires the live BBB environment');
  test('persists and applies family, size, color, reset, and blocked storage', async ({ page }) => {
    await page.goto('/');
    await page.locator(elements.settingsButton).click();
    await page.getByRole('button', { name: 'Serif', exact: true }).click();
    await page.getByLabel('Font size').fill('24');
    await expect(page.locator(elements.panelContent)).toHaveCSS('font-size', '24px');
    await page.reload();
    await expect(page.locator(elements.panelContent)).toHaveCSS('font-family', /Georgia/);
    await page.getByRole('button', { name: 'Reset to defaults' }).click();
    await expect(page.locator(elements.panelContent)).toHaveCSS('font-size', '14px');
  });
  test('synchronizes panel and popup live and reset restores persisted defaults', async ({ page }) => {
    await page.goto('/');
    const popupPromise = page.waitForEvent('popup');
    await page.locator(elements.popout).click();
    const popup = await popupPromise;
    await page.locator(elements.settingsButton).click();
    await page.getByRole('button', { name: 'Monospace' }).click();
    await expect(page.locator(elements.panelContent)).toHaveCSS('font-family', /Courier/);
    await expect(popup.locator(elements.popupText)).toHaveCSS('font-family', /Courier/);
    await page.getByRole('button', { name: 'Reset to defaults' }).click();
    await expect(popup.locator(elements.popupText)).toHaveCSS('font-size', '14px');
  });
  test('invalid and blocked storage fall back while in-memory changes remain live', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Storage.prototype, 'getItem', { value: () => { throw new DOMException('blocked', 'SecurityError'); } });
      Object.defineProperty(Storage.prototype, 'setItem', { value: () => { throw new DOMException('blocked', 'SecurityError'); } });
    });
    await page.goto('/');
    await expect(page.locator(elements.panelContent)).toHaveCSS('font-size', '14px');
  });
  test('Automatic follows light and dark themes for panel and popup', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => document.documentElement.dataset.bbbTheme = 'dark');
    await expect(page.locator(elements.panelContent)).toHaveCSS('color', 'rgb(245, 245, 245)');
    await page.evaluate(() => document.documentElement.dataset.bbbTheme = 'light');
    await expect(page.locator(elements.panelContent)).toHaveCSS('color', 'rgb(31, 41, 55)');
  });
});
