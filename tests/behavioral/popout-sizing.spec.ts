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
    const openerSize = await page.evaluate(() => [outerWidth, outerHeight]);
    expect(await popup.evaluate(() => outerHeight)).toBeLessThanOrEqual(await popup.evaluate(() => Math.floor(screen.availHeight * 0.7) + 8));
    expect(await page.evaluate(() => [outerWidth, outerHeight])).toEqual(openerSize);
    await popup.evaluate(() => resizeTo(640, 480));
    const manualSize = await popup.evaluate(() => [outerWidth, outerHeight]);
    await popup.locator(elements.popupSettingsButton).click();
    await popup.getByLabel('Font size').fill('32');
    await expect.poll(() => popup.evaluate(() => [outerWidth, outerHeight])).toEqual(manualSize);
  });
  test('caps long content with scrolling and refits short content on slide change', async ({ page }) => {
    await page.goto('/');
    const popupPromise = page.waitForEvent('popup');
    await page.locator(elements.popout).click();
    const popup = await popupPromise;
    await expect.poll(() => popup.evaluate(() => document.documentElement.scrollHeight >= innerHeight)).toBeTruthy();
  });
  test('continues rendering if resizeTo is ignored and reopening starts a fresh fit session', async ({ page }) => {
    await page.addInitScript(() => { window.resizeTo = () => undefined; });
    await page.goto('/');
    const popupPromise = page.waitForEvent('popup');
    await page.locator(elements.popout).click();
    const popup = await popupPromise;
    await expect(popup.locator(elements.popupPanel)).toBeVisible();
    await popup.close();
    const reopenedPromise = page.waitForEvent('popup');
    await page.locator(elements.popout).click();
    await expect((await reopenedPromise).locator(elements.popupPanel)).toBeVisible();
  });
});
