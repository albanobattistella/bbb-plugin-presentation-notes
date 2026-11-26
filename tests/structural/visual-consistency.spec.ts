import { expect, Page, test } from '@playwright/test';
import { resolve } from 'path';

import { createAndJoinMeeting, openSpeakerNotesPanel, uploadPresentation } from '../core/session';
import { elements } from '../elements';

const fixture = resolve(__dirname, '../fixtures/formatted-notes.pptx');
const LIGHT_STROKE = 'rgb(184, 201, 216)';
const DARK_STROKE = 'rgb(51, 55, 58)';
const BBB_PRIMARY = 'rgb(15, 112, 215)';

// Every line and outline the plugin draws on one surface, by name, with its computed colour.
const strokes = (page: Page, prefix: string) => page.evaluate((testIdPrefix) => {
  const byTestId = (name: string) => document.querySelector<HTMLElement>(`[data-test="${testIdPrefix}-${name}"]`);
  const color = (element: Element | null | undefined, side: 'Top' | 'Bottom' | 'Left') => (
    element ? getComputedStyle(element)[`border${side}Color`] : 'missing'
  );
  const found: Record<string, string> = {
    commandBarLine: color(byTestId('command-bar'), 'Bottom'),
    upNextCard: color(byTestId('up-next'), 'Top'),
    upNextThumbnail: color(byTestId('up-next')?.querySelector('img'), 'Top'),
    fontButtonsFrame: color(byTestId('font-decrease')?.parentElement, 'Top'),
    fontButtonsDivider: color(byTestId('font-increase'), 'Left'),
  };
  const popout = byTestId('popout');
  if (popout) found.popoutButtonFrame = color(popout, 'Top');
  const titleBar = byTestId('title-bar');
  if (titleBar) found.titleBarLine = color(titleBar, 'Bottom');
  return found;
}, prefix);

const expectOneColor = (found: Record<string, string>, expected: string) => {
  for (const [name, value] of Object.entries(found)) expect.soft(value, name).toBe(expected);
};

const setTheme = (page: Page, dark: boolean) => page.evaluate((enabled) => {
  document.documentElement.dataset.bbbTheme = enabled ? 'dark' : 'light';
  window.dispatchEvent(new CustomEvent('darkmodechange', { detail: { enabled } }));
}, dark);

const iconColor = async (page: Page, selector: string) => {
  await page.locator(selector).hover();
  await page.waitForTimeout(300);
  return page.locator(`${selector} i`).evaluate((icon) => getComputedStyle(icon).color);
};

test.describe('speaker notes visual consistency', () => {
  test.skip(!process.env.BBB_URL || !process.env.BBB_SECRET, 'requires BBB credentials');
  // Both tests upload a deck, which takes longer than the default 30 s on a busy server.
  test.setTimeout(120000);

  test('draws every line in the panel with the BBB separator colour and one hover style', async ({ page }) => {
    const session = await createAndJoinMeeting(page);
    try {
      await uploadPresentation(page, fixture);
      await openSpeakerNotesPanel(page);
      await expect(page.locator(elements.upNextThumbnail)).toBeVisible();

      const headerLine = await page.evaluate(() => {
        const separator = document.querySelector('[data-test^="sidekick_header_"]')?.parentElement?.querySelector('hr');
        return separator ? getComputedStyle(separator).borderBottomColor : 'missing';
      });
      expect(headerLine).toBe(LIGHT_STROKE);
      expectOneColor(await strokes(page, 'speaker-notes'), headerLine);

      expect.soft(await iconColor(page, elements.popout), 'pop-out icon on hover')
        .toBe(await iconColor(page, elements.fontIncrease));

      const popupPromise = page.waitForEvent('popup');
      await page.locator(elements.popout).click();
      await (await popupPromise).locator(elements.popupPanel).waitFor();
      await expect(page.locator(elements.bringBack)).toBeVisible();
      expect.soft(await page.locator(elements.bringBack).evaluate((button) => getComputedStyle(button).backgroundColor))
        .toBe(BBB_PRIMARY);
    } finally {
      await session.end();
    }
  });

  test('draws every line in the pop-out with one colour per theme', async ({ page }) => {
    const session = await createAndJoinMeeting(page);
    try {
      await uploadPresentation(page, fixture);
      await openSpeakerNotesPanel(page);
      const popupPromise = page.waitForEvent('popup');
      await page.locator(elements.popout).click();
      const popup = await popupPromise;
      await expect(popup.locator(elements.popupUpNextThumbnail)).toBeVisible();

      expectOneColor(await strokes(popup, 'speaker-notes-popup'), LIGHT_STROKE);

      await setTheme(page, true);
      await expect.poll(() => popup.locator(elements.popupPanel).evaluate((panel) => getComputedStyle(panel).backgroundColor))
        .toBe('rgb(24, 26, 27)');
      expectOneColor(await strokes(popup, 'speaker-notes-popup'), DARK_STROKE);
    } finally {
      await setTheme(page, false);
      await session.end();
    }
  });
});
