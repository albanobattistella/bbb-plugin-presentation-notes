import { expect, Locator, Page, test } from '@playwright/test';
import { resolve } from 'path';
import { elements } from '../elements';
import { createAndJoinMeeting, openSpeakerNotesPanel, uploadPresentation } from '../core/session';

const fixture = resolve(__dirname, '../fixtures/formatted-notes.pptx');
const openPopup = async (page: Page): Promise<Page> => {
  const popupPromise = page.waitForEvent('popup');
  await page.locator(elements.popout).click();
  return popupPromise;
};
const setTheme = (page: Page, dark: boolean) => page.evaluate((enabled) => {
  document.documentElement.dataset.bbbTheme = enabled ? 'dark' : 'light';
  window.dispatchEvent(new CustomEvent('darkmodechange', { detail: { enabled } }));
}, dark);
const expectButtonsToFit = async (form: Locator, container: Locator) => {
  const bounds = await container.boundingBox();
  if (!bounds) throw new Error('Settings container is not visible');
  const fits = await form.locator('button').evaluateAll((buttons, bounds) => buttons.every((button) => {
    const box = button.getBoundingClientRect();
    return button.scrollWidth <= button.clientWidth && box.left >= bounds.left && box.right <= bounds.right;
  }), bounds);
  expect(fits).toBe(true);
};

test.describe('reading settings', () => {
  test.skip(!process.env.BBB_URL || !process.env.BBB_SECRET, 'requires BBB credentials');

  test('persists settings across a fresh join and reset writes defaults', async ({ page }) => {
    const session = await createAndJoinMeeting(page);
    try {
      await uploadPresentation(page, fixture);
      await openSpeakerNotesPanel(page);
      await page.locator(elements.settingsButton).click();
      await page.getByRole('button', { name: 'Serif', exact: true }).click();
      await page.getByLabel('Font size').fill('24');
      await page.getByLabel('Automatic').uncheck();
      await page.getByLabel('Text color').fill('#123456');
      const panelForm = page.locator('[data-test="speaker-notes-settings"]');
      await expect(panelForm).toHaveCSS('font-family', /Source Sans Pro/);
      expect(await page.locator(elements.panel).evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
      expect(await page.getByLabel('Font size').evaluate((element) => element.getBoundingClientRect().right <= element.closest('[data-test="speaker-notes-panel"]')!.getBoundingClientRect().right)).toBe(true);
      await session.joinModerator(page, 'Rejoined Moderator');
      await openSpeakerNotesPanel(page);
      await expect(page.locator(elements.panelContent)).toHaveCSS('font-family', /Georgia/);
      await expect(page.locator(elements.panelContent)).toHaveCSS('font-size', '24px');
      await expect(page.locator(elements.panelContent)).toHaveCSS('color', 'rgb(18, 52, 86)');
      await page.locator(elements.settingsButton).click();
      await page.getByRole('button', { name: 'Reset to defaults' }).click();
      await expect(page.locator(elements.panelContent)).toHaveCSS('font-size', '14px');
      expect(await page.evaluate(() => localStorage.getItem('bbb-plugin-presentation-notes.settings.v1'))).toContain('"size":14');
    } finally { await session.end(); }
  });

  test('synchronizes panel and popup live', async ({ page }) => {
    const session = await createAndJoinMeeting(page);
    try {
      await uploadPresentation(page, fixture);
      await openSpeakerNotesPanel(page);
      await page.locator(elements.settingsButton).click();
      const panelForm = page.locator('[data-test="speaker-notes-settings"]');
      for (const family of ['Default', 'Sans-serif', 'Serif', 'Monospace']) {
        await panelForm.getByRole('button', { name: family, exact: true }).click();
        await expectButtonsToFit(panelForm, page.locator(elements.panel));
      }
      await page.getByLabel('Font size').fill('30');
      await page.getByLabel('Automatic').uncheck();
      await page.getByLabel('Text color').fill('#123456');
      await expect(page.locator(elements.panelContent)).toHaveCSS('font-family', /Courier/);
      await expect(page.locator(elements.panelContent)).toHaveCSS('color', 'rgb(18, 52, 86)');
      const popup = await openPopup(page);
      await expect.poll(() => popup.evaluate(async () => {
        await document.fonts.ready;
        return [...document.fonts].some((font) => font.family.includes('Source Sans Pro') && font.status === 'loaded');
      })).toBe(true);
      await expect(popup.locator(elements.popupText)).toHaveCSS('font-family', /Courier/);
      await expect(popup.locator(elements.popupText)).toHaveCSS('font-size', '30px');
      await expect(popup.locator(elements.popupText)).toHaveCSS('color', 'rgb(18, 52, 86)');
      await expect(popup.locator(elements.popupSettingsButton)).toHaveCSS('color', 'rgb(31, 41, 55)');
      await popup.locator(elements.popupSettingsButton).click();
      const popupForm = popup.locator('[data-test="speaker-notes-settings"]');
      await expect(popupForm).toHaveCSS('font-family', /Source Sans Pro/);
      for (const button of await popupForm.getByRole('button').all()) {
        await expect(button).toHaveCSS('font-family', /Source Sans Pro/);
      }
      await expect(popupForm.getByText('Reading settings')).toHaveCSS('color', 'rgb(31, 41, 55)');
      await expect(popup.locator('[data-test="speaker-notes-popup-settings-icon"]')).toBeVisible();
      await expectButtonsToFit(popupForm, popup.locator(elements.popupPanel));
      await popup.getByRole('button', { name: 'Reset to defaults' }).click();
      await expectButtonsToFit(popupForm, popup.locator(elements.popupPanel));
      await expect(popup.locator(elements.popupText)).toHaveCSS('font-size', '14px');
      await expect(popup.locator(elements.popupText)).toHaveCSS('color', 'rgb(31, 41, 55)');
      await expect(popup.locator(elements.popupSettingsButton)).toHaveCSS('color', 'rgb(31, 41, 55)');
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem('bbb-plugin-presentation-notes.settings.v1') || 'null'))).toEqual({
        version: 1,
        family: 'default',
        size: 14,
        color: 'auto',
      });
      await popup.close();
      await expect(page.locator(elements.panelContent)).toBeVisible();
      await expect(page.locator(elements.panelContent)).toHaveCSS('font-size', '14px');
      await expect(page.locator(elements.panelContent)).toHaveCSS('color', 'rgb(31, 41, 55)');
    } finally { await session.end(); }
  });

  test('invalid seeded storage falls back per field', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('bbb-plugin-presentation-notes.settings.v1', JSON.stringify({ version: 1, family: 'Comic', size: 'huge', color: 'red' })));
    const session = await createAndJoinMeeting(page);
    try {
      await uploadPresentation(page, fixture);
      await openSpeakerNotesPanel(page);
      await expect(page.locator(elements.panelContent)).toHaveCSS('font-size', '14px');
      await expect(page.locator(elements.panelContent)).toHaveCSS('color', 'rgb(31, 41, 55)');
    } finally { await session.end(); }
  });

  test('blocked get and set keep in-memory updates live', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Storage.prototype, 'getItem', { value: () => { throw new DOMException('blocked', 'SecurityError'); } });
      Object.defineProperty(Storage.prototype, 'setItem', { value: () => { throw new DOMException('blocked', 'SecurityError'); } });
    });
    const session = await createAndJoinMeeting(page);
    try {
      await uploadPresentation(page, fixture);
      await openSpeakerNotesPanel(page);
      await page.locator(elements.settingsButton).click();
      await page.getByLabel('Font size').fill('28');
      await expect(page.locator(elements.panelContent)).toHaveCSS('font-size', '28px');
    } finally { await session.end(); }
  });

  test('Automatic follows both themes in panel and popup for presenter and non-presenter moderator', async ({ browser, page }) => {
    const session = await createAndJoinMeeting(page);
    const moderatorContext = await browser.newContext();
    const moderator = await moderatorContext.newPage();
    try {
      await uploadPresentation(page, fixture);
      await session.joinModerator(moderator, 'Non-presenter Moderator');
      for (const participant of [page, moderator]) {
        await openSpeakerNotesPanel(participant);
        const popup = await openPopup(participant);
        await setTheme(participant, true);
        await expect(participant.locator(elements.panelContent)).toHaveCSS('color', 'rgb(245, 245, 245)');
        await expect(popup.locator(elements.popupPanel)).toHaveCSS('background-color', 'rgb(24, 26, 27)');
        await expect(popup.locator('[data-test="speaker-notes-popup-slide-heading"]')).toHaveCSS('color', 'rgb(245, 245, 245)');
        await expect(popup.locator('[data-test="speaker-notes-popup-slide-heading"]')).toHaveCSS('font-family', /Source Sans Pro/);
        await expect(popup.locator(elements.popupSettingsButton)).toHaveCSS('color', 'rgb(245, 245, 245)');
        await popup.locator(elements.popupSettingsButton).click();
        await expect(popup.getByText('Reading settings')).toHaveCSS('color', 'rgb(245, 245, 245)');
        await page.locator('button[data-test="nextSlide"]').click();
        await expect(popup.locator('[data-test="speaker-notes-popup-empty"]')).toHaveCSS('color', 'rgb(245, 245, 245)');
        await expect(popup.locator('[data-test="speaker-notes-popup-empty"]')).toHaveCSS('font-family', /Source Sans Pro/);
        await page.locator('button[data-test="previousSlide"]').click();
        await setTheme(participant, false);
        await expect(participant.locator(elements.panelContent)).toHaveCSS('color', 'rgb(31, 41, 55)');
        await expect(popup.locator(elements.popupText)).toHaveCSS('color', 'rgb(31, 41, 55)');
      }
    } finally {
      await moderatorContext.close();
      await session.end();
    }
  });
});
