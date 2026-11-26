import { expect, Page, test } from '@playwright/test';
import { resolve } from 'path';
import { elements } from '../elements';
import { createAndJoinMeeting, openSpeakerNotesPanel, uploadPresentation } from '../core/session';

const fixture = resolve(__dirname, '../fixtures/formatted-notes.pptx');
const openPopup = async (page: Page): Promise<Page> => {
  const popupPromise = page.waitForEvent('popup');
  await page.locator(elements.popout).click();
  const popup = await popupPromise;
  await expect(popup.locator(elements.popupPanel)).toBeVisible();
  return popup;
};
// Steps the shared font size with the panel buttons until it reaches the target (2 px per click).
// The size is read from the saved value, since the panel shows no notes while the pop-out is open.
const setFontSize = async (page: Page, size: number): Promise<void> => {
  const savedSize = () => page.evaluate(() => {
    const saved = localStorage.getItem('bbb-plugin-presentation-notes.settings.v1');
    return saved ? (JSON.parse(saved) as { size: number }).size : 14;
  });
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const current = await savedSize();
    if (current === size) return;
    await page.locator(current < size ? elements.fontIncrease : elements.fontDecrease).click();
  }
};

test.describe('speaker notes pop-out sizing', () => {
  test.skip(!process.env.BBB_URL || !process.env.BBB_SECRET, 'requires BBB credentials');

  test('opens short notes small without resizing the opener', async ({ page }) => {
    const session = await createAndJoinMeeting(page);
    try {
      await uploadPresentation(page, fixture);
      await page.locator('button[data-test="nextSlide"]').click();
      await openSpeakerNotesPanel(page);
      const openerSize = await page.evaluate(() => [outerWidth, outerHeight]);
      const popup = await openPopup(page);
      // The window fits the whole panel layout (title bar, header, notes, navigation) and no more
      const fittedHeight = () => popup.evaluate(() => document.getElementById('presentation-notes-popup-root')!.scrollHeight + outerHeight - innerHeight);
      await expect.poll(async () => (await popup.evaluate(() => outerHeight)) - (await fittedHeight())).toBeLessThanOrEqual(8);
      const smallHeight = await popup.evaluate(() => outerHeight);
      for (let click = 0; click < 4; click += 1) await popup.locator(elements.popupFontIncrease).click();
      await expect.poll(() => popup.evaluate(() => outerHeight)).toBeGreaterThan(smallHeight);
      await expect.poll(() => popup.locator('[data-test="speaker-notes-popup-content"]').evaluate((content) => content.scrollHeight <= content.clientHeight)).toBeTruthy();
      for (let click = 0; click < 4; click += 1) await popup.locator(elements.popupFontDecrease).click();
      await expect.poll(() => popup.evaluate(() => outerHeight)).toBe(smallHeight);
      expect(await page.evaluate(() => [outerWidth, outerHeight])).toEqual(openerSize);
    } finally { await session.end(); }
  });

  test('caps long content with scrolling then shrinks for a short slide', async ({ page }) => {
    const session = await createAndJoinMeeting(page);
    try {
      await uploadPresentation(page, fixture);
      await openSpeakerNotesPanel(page);
      await setFontSize(page, 32);
      const popup = await openPopup(page);
      await expect.poll(() => popup.evaluate(() => outerWidth)).toBeLessThanOrEqual(await popup.evaluate(() => Math.floor(opener.screen.availWidth * 0.4) + 8));
      await expect.poll(() => popup.evaluate(() => outerHeight)).toBeLessThanOrEqual(await popup.evaluate(() => opener.screen.availHeight));
      await expect.poll(() => popup.locator('[data-test="speaker-notes-popup-content"]').evaluate((content) => content.scrollHeight > content.clientHeight)).toBeTruthy();
      const longHeight = await popup.evaluate(() => outerHeight);
      await page.locator('button[data-test="nextSlide"]').click();
      await expect.poll(() => popup.evaluate(() => outerHeight)).toBeLessThan(longHeight);
    } finally { await session.end(); }
  });

  test('manual resize outside the own-resize window permanently disables refits', async ({ page }) => {
    const session = await createAndJoinMeeting(page);
    try {
      await uploadPresentation(page, fixture);
      await openSpeakerNotesPanel(page);
      const popup = await openPopup(page);
      await popup.waitForTimeout(600);
      await popup.evaluate(() => resizeTo(640, 480));
      await popup.waitForTimeout(100);
      const manualSize = await popup.evaluate(() => [outerWidth, outerHeight]);
      await setFontSize(page, 30);
      await page.locator('button[data-test="nextSlide"]').click();
      await expect.poll(() => popup.evaluate(() => [outerWidth, outerHeight])).toEqual(manualSize);
    } finally { await session.end(); }
  });

  test('ignored resizeTo does not loop and content and font size continue updating', async ({ page, context }) => {
    await context.addInitScript(() => { window.resizeTo = () => undefined; });
    const session = await createAndJoinMeeting(page);
    try {
      await uploadPresentation(page, fixture);
      await openSpeakerNotesPanel(page);
      const popup = await openPopup(page);
      await setFontSize(page, 28);
      await expect(popup.locator(elements.popupText)).toHaveCSS('font-size', '28px');
      await page.locator('button[data-test="nextSlide"]').click();
      await expect(popup.locator('[data-test="speaker-notes-popup-empty"]')).toBeVisible();
    } finally { await session.end(); }
  });

  test('reopening after a manual resize starts a fresh fit session', async ({ page }) => {
    const session = await createAndJoinMeeting(page);
    try {
      await uploadPresentation(page, fixture);
      await openSpeakerNotesPanel(page);
      const popup = await openPopup(page);
      await popup.waitForTimeout(600);
      await popup.evaluate(() => resizeTo(700, 500));
      await popup.close();
      await page.waitForTimeout(600);
      const reopened = await openPopup(page);
      await expect.poll(() => reopened.evaluate(() => outerHeight)).not.toBe(500);
      await expect.poll(() => reopened.evaluate(() => {
        const root = document.getElementById('presentation-notes-popup-root');
        const content = document.querySelector('[data-test="speaker-notes-popup-content"]');
        const contentHeight = (content?.scrollHeight || 0) + Math.max(0, (root?.scrollHeight || 0) - (content?.clientHeight || 0));
        const chromeHeight = Math.max(0, outerHeight - innerHeight);
        const fittedHeight = Math.min(
          opener.screen.availHeight,
          Math.max(160, Math.ceil(contentHeight + chromeHeight)),
        );
        return Math.abs(outerHeight - fittedHeight);
      })).toBeLessThanOrEqual(8);
    } finally { await session.end(); }
  });
});
