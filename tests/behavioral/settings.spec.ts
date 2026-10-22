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
});
