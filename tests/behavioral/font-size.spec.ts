import { expect, Page, test } from '@playwright/test';
import { resolve } from 'path';
import { elements } from '../elements';
import { createAndJoinMeeting, openSpeakerNotesPanel, uploadPresentation } from '../core/session';

const fixture = resolve(__dirname, '../fixtures/formatted-notes.pptx');
const fontSize = (page: Page, selector: string) => page.locator(selector).evaluate((element) => getComputedStyle(element).fontSize);

test.describe('notes font size', () => {
  test.skip(!process.env.BBB_URL || !process.env.BBB_SECRET, 'requires BBB credentials');

  test('A+ and A- step the size, stop at the limits and keep the size after a new join', async ({ page }) => {
    const session = await createAndJoinMeeting(page);
    try {
      await page.evaluate(() => localStorage.removeItem('bbb-plugin-presentation-notes.settings.v1'));
      await uploadPresentation(page, fixture);
      await openSpeakerNotesPanel(page);
      await expect(page.locator(elements.notesText)).toHaveCSS('font-size', '14px');
      await expect(page.locator('[data-test="speaker-notes-settings-button"]')).toHaveCount(0);

      await page.locator(elements.fontIncrease).click();
      await expect(page.locator(elements.notesText)).toHaveCSS('font-size', '16px');
      for (let click = 0; click < 10; click += 1) {
        if (await page.locator(elements.fontIncrease).isDisabled()) break;
        await page.locator(elements.fontIncrease).click();
      }
      await expect(page.locator(elements.notesText)).toHaveCSS('font-size', '32px');
      await expect(page.locator(elements.fontIncrease)).toBeDisabled();

      for (let click = 0; click < 12; click += 1) {
        if (await page.locator(elements.fontDecrease).isDisabled()) break;
        await page.locator(elements.fontDecrease).click();
      }
      await expect(page.locator(elements.notesText)).toHaveCSS('font-size', '10px');
      await expect(page.locator(elements.fontDecrease)).toBeDisabled();

      for (let click = 0; click < 4; click += 1) await page.locator(elements.fontIncrease).click();
      await expect(page.locator(elements.notesText)).toHaveCSS('font-size', '18px');
      await session.joinModerator(page, 'Rejoined Moderator');
      await openSpeakerNotesPanel(page);
      await expect(page.locator(elements.notesText)).toHaveCSS('font-size', '18px');
      expect(await page.evaluate(() => localStorage.getItem('bbb-plugin-presentation-notes.settings.v1'))).toContain('"size":18');
    } finally {
      await page.evaluate(() => localStorage.removeItem('bbb-plugin-presentation-notes.settings.v1'));
      await session.end();
    }
  });

  test('the size changes together in the panel and the pop-out and the text follows the theme color', async ({ page }) => {
    const session = await createAndJoinMeeting(page);
    try {
      await page.evaluate(() => localStorage.removeItem('bbb-plugin-presentation-notes.settings.v1'));
      await uploadPresentation(page, fixture);
      await openSpeakerNotesPanel(page);
      const popupPromise = page.waitForEvent('popup');
      await page.locator(elements.popout).click();
      const popup = await popupPromise;
      await expect(popup.locator(elements.popupText)).toBeVisible();

      await popup.locator(elements.popupFontIncrease).click();
      await expect(popup.locator(elements.popupText)).toHaveCSS('font-size', '16px');
      await page.locator(elements.fontIncrease).click();
      await expect(popup.locator(elements.popupText)).toHaveCSS('font-size', '18px');
      expect(await fontSize(popup, elements.popupText)).toBe('18px');
      await expect(popup.locator(elements.popupText)).toHaveCSS('color', 'rgb(31, 41, 55)');

      await popup.locator(elements.popupBringBack).click();
      await expect(page.locator(elements.notesText)).toHaveCSS('font-size', '18px');
    } finally {
      await page.evaluate(() => localStorage.removeItem('bbb-plugin-presentation-notes.settings.v1'));
      await session.end();
    }
  });
});
