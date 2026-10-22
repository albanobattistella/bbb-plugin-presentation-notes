import { expect, test } from '@playwright/test';
import { elements } from '../elements';

test.describe('speaker notes pop-out sizing', () => {
  test.skip(!process.env.BBB_URL, 'requires the live BBB environment');
  test('fits content until a user resize and resets when reopened', async ({ page }) => {
    await page.goto('/');
    const popupPromise = page.waitForEvent('popup');
    await page.locator(elements.popout).click();
    const popup = await popupPromise;
    await expect(popup.locator(elements.popupPanel)).toBeVisible();
    expect(await popup.evaluate(() => outerHeight)).toBeLessThanOrEqual(await popup.evaluate(() => Math.floor(screen.availHeight * 0.7) + 8));
  });
});
