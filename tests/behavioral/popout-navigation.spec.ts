import { Browser, expect, Page, test } from '@playwright/test';
import { resolve } from 'path';
import { elements } from '../elements';
import { createAndJoinMeeting, openSpeakerNotesPanel, uploadPresentation } from '../core/session';

const fixture = resolve(__dirname, '../fixtures/formatted-notes.pptx');
const slideSelect = 'select[data-test="skipSlide"]';

const openPopup = async (page: Page): Promise<Page> => {
  const popupPromise = page.waitForEvent('popup');
  await page.locator(elements.popout).click();
  const popup = await popupPromise;
  await popup.setViewportSize({ width: 560, height: 700 });
  await expect(popup.locator(elements.popupPanel)).toBeVisible();
  return popup;
};

// Slide shown to everyone in the meeting, as the meeting window reports it.
const meetingSlide = (page: Page) => page.locator(slideSelect).inputValue();

const setTheme = (page: Page, dark: boolean) => page.evaluate((enabled) => {
  document.documentElement.dataset.bbbTheme = enabled ? 'dark' : 'light';
  window.dispatchEvent(new CustomEvent('darkmodechange', { detail: { enabled } }));
}, dark);

const joinSecondModerator = async (browser: Browser, joinModerator: (page: Page, name: string) => Promise<void>) => {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await joinModerator(page, 'Second Moderator');
  return { context, page };
};

test.describe('speaker notes pop-out navigation', () => {
  test.skip(!process.env.BBB_URL || !process.env.BBB_SECRET, 'requires BBB credentials');

  test('the presenter changes slides from the pop-out with buttons and keys', async ({ page }) => {
    const session = await createAndJoinMeeting(page);
    try {
      await uploadPresentation(page, fixture);
      await openSpeakerNotesPanel(page);
      await expect.poll(() => meetingSlide(page)).toBe('1');
      const popup = await openPopup(page);

      await expect(popup.locator(elements.popupNavigator)).toBeVisible();
      await expect(popup.locator(elements.popupCounter)).toHaveText(await page.locator(elements.counter).textContent() ?? '');
      await expect(popup.locator(elements.popupPrevious)).toBeDisabled();

      await popup.locator(elements.popupNext).click();
      await expect.poll(() => meetingSlide(page)).toBe('2');
      await expect(popup.locator(elements.popupHeading)).toHaveText('Slide 2 of 11');
      await expect(popup.locator(elements.popupCounter)).toHaveText(await page.locator(elements.counter).textContent() ?? '');

      // Like the buttons, a key moves once the neighbouring slide is known
      const press = async (key: string, expected: string) => {
        await expect(popup.locator(elements.popupNext)).toBeEnabled();
        await expect(popup.locator(elements.popupPrevious)).toBeEnabled();
        await popup.keyboard.press(key);
        await expect.poll(() => meetingSlide(page)).toBe(expected);
        await expect(popup.locator(elements.popupHeading)).toHaveText(`Slide ${expected} of 11`);
      };
      await popup.locator(elements.popupHeading).click();
      await press('ArrowRight', '3');
      await press('ArrowLeft', '2');
      await press('PageDown', '3');
      await press('PageUp', '2');
      await press('ArrowRight', '3');

      await expect(popup.locator(elements.popupPrevious)).toBeEnabled();
      await popup.locator(elements.popupPrevious).click();
      await expect.poll(() => meetingSlide(page)).toBe('2');

    } finally { await session.end(); }
  });

  test('a moderator who is not presenting sees the counter with navigation disabled', async ({ browser, page }) => {
    const session = await createAndJoinMeeting(page);
    const second = await joinSecondModerator(browser, session.joinModerator);
    try {
      await uploadPresentation(page, fixture);
      await openSpeakerNotesPanel(second.page);
      const popup = await openPopup(second.page);
      await expect(popup.locator(elements.popupCounter)).toHaveText(await second.page.locator(elements.counter).textContent() ?? '');
      await expect(popup.locator(elements.popupPrevious)).toBeDisabled();
      await expect(popup.locator(elements.popupNext)).toBeDisabled();
      await expect(popup.locator(`${elements.popupUpNext} img`)).toHaveCount(0);
      await popup.locator(elements.popupHeading).click();
      await popup.keyboard.press('ArrowRight');
      await popup.waitForTimeout(1000);
      expect(await meetingSlide(page)).toBe('1');
    } finally {
      await second.context.close();
      await session.end();
    }
  });

  test('the pop-out header matches the panel and brings the notes back', async ({ page }) => {
    const session = await createAndJoinMeeting(page);
    try {
      await uploadPresentation(page, fixture);
      await openSpeakerNotesPanel(page);
      const popup = await openPopup(page);
      const actions = popup.locator(elements.popupHeaderActions);
      await expect(actions.locator('button')).toHaveCount(2);
      await expect(actions.locator(elements.popupFontDecrease)).toHaveCount(1);
      await expect(actions.locator(elements.popupFontIncrease)).toHaveCount(1);
      await expect(popup.locator(elements.popupTitleBar).locator(elements.popupBringBack)).toHaveCount(1);
      await expect(popup.locator(elements.popupBringBack).locator('i.icon-bbb-exit_fullscreen')).toHaveCSS('font-family', /bbb-icons/);
      const actionsBox = await actions.boundingBox();
      expect(actionsBox && actionsBox.x + actionsBox.width).toBeGreaterThan(480);

      await popup.locator(elements.popupBringBack).click();
      await expect.poll(() => popup.isClosed()).toBeTruthy();
      await expect(page.locator(elements.inAnotherWindow)).toHaveCount(0);
      await expect(page.locator(elements.panelContent)).toBeVisible();
    } finally { await session.end(); }
  });

  test('the pop-out shows the panel title bar and the same header actions', async ({ page }) => {
    const session = await createAndJoinMeeting(page);
    try {
      await uploadPresentation(page, fixture);
      await openSpeakerNotesPanel(page);
      const popup = await openPopup(page);
      await expect(popup.locator(elements.popupTitleBar)).toHaveText('SPEAKER NOTES');
      await expect(popup.locator(elements.popupFontDecrease).locator('i')).toHaveClass(/icon-bbb-text_decrease/);
      await expect(popup.locator(elements.popupFontIncrease).locator('i')).toHaveClass(/icon-bbb-text_increase/);
      // The icon font itself is loaded in the pop-out, so the icons are drawn and not blank
      await expect.poll(() => popup.evaluate(() => Array.from(document.fonts)
        .some((face) => face.family.replace(/"/g, '') === 'bbb-icons' && face.status === 'loaded'))).toBe(true);
      await expect(page.locator(elements.fontIncrease).locator('i')).toHaveClass(/icon-bbb-text_increase/);
    } finally { await session.end(); }
  });

  test('the pop-out navigation follows the dark theme', async ({ page }) => {
    const session = await createAndJoinMeeting(page);
    try {
      await uploadPresentation(page, fixture);
      await openSpeakerNotesPanel(page);
      const popup = await openPopup(page);
      await expect(popup.locator(elements.popupUpNext)).toHaveCSS('border-color', 'rgb(228, 231, 236)');
      await setTheme(page, true);
      await expect(popup.locator(elements.popupUpNext)).toHaveCSS('border-color', 'rgb(51, 55, 58)');
      await expect(popup.locator(elements.popupCounter)).toHaveCSS('color', 'rgb(174, 180, 188)');
      await expect(popup.locator(`${elements.popupUpNext} img`)).toHaveCSS('background-color', 'rgb(58, 63, 68)');
    } finally { await session.end(); }
  });
});
