import { expect, Page, test } from '@playwright/test';
import { resolve } from 'path';

import { createAndJoinMeeting, openSpeakerNotesPanel, uploadPresentation } from '../core/session';
import { elements } from '../elements';

test('opens, focuses, and brings back the standard pop-out action', async ({ page }) => {
  const session = await createAndJoinMeeting(page);
  try {
    await openSpeakerNotesPanel(page);

    await expect(page.locator(elements.expand)).toHaveCount(0);
    const actions = page.locator(elements.headerActions);
    await expect(actions.locator('button')).toHaveCount(3);
    await expect(actions.locator(elements.fontDecrease)).toHaveCount(1);
    await expect(actions.locator(elements.fontIncrease)).toHaveCount(1);

    const popout = actions.locator(elements.popout);
    const icon = popout.locator('i.icon-bbb-popout_window');
    await expect(popout).toHaveCount(1);
    await expect(icon).toHaveCount(1);
    await expect(popout).not.toContainText('▣');
    await expect(popout).toBeEnabled();

    const iconStyle = await icon.evaluate((element) => ({
      content: getComputedStyle(element, '::before').content,
      fontFamily: getComputedStyle(element).fontFamily,
    }));
    expect(iconStyle.fontFamily).toContain('bbb-icons');
    expect(iconStyle.content).toBe(JSON.stringify('\ue956'));

    const popupPromise = page.context().waitForEvent('page');
    await popout.click();
    const popup = await popupPromise;
    await expect(popup.locator(elements.popupPanel)).toBeVisible();
    await expect(page.locator(elements.inAnotherWindow)).toBeVisible();

    const pageCount = page.context().pages().length;
    await page.bringToFront();
    await popout.click();
    await expect.poll(() => page.context().pages().length).toBe(pageCount);
    await expect.poll(() => popup.evaluate(() => document.hasFocus())).toBe(true);

    await page.bringToFront();
    await page.locator(elements.bringBack).click();
    await expect.poll(() => popup.isClosed()).toBe(true);
    await expect(page.locator(elements.inAnotherWindow)).toHaveCount(0);
    await expect(page.locator(elements.panelContent)).toBeVisible();
  } finally {
    await session.end();
  }
});

const fixture = resolve(__dirname, '../fixtures/formatted-notes.pptx');

const box = async (page: Page, selector: string) => {
  const rect = await page.locator(selector).first().boundingBox();
  if (!rect) throw new Error(`${selector} has no box`);
  return rect;
};

// Steps the shared font size with the panel buttons until it reaches the target (2 px per click).
const setFontSize = async (page: Page, size: number): Promise<void> => {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const current = await page.locator(elements.notesText).evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    if (current === size) return;
    await page.locator(current < size ? elements.fontIncrease : elements.fontDecrease).click();
  }
};

test.describe('speaker notes command bar', () => {
  test.skip(!process.env.BBB_URL || !process.env.BBB_SECRET, 'requires BBB credentials');
  // Both tests upload a deck, which takes longer than the default 30 s on a busy server.
  test.setTimeout(120000);

  test('lines the commands up on one bar under the panel header', async ({ page }) => {
    const session = await createAndJoinMeeting(page);
    try {
      await uploadPresentation(page, fixture);
      await openSpeakerNotesPanel(page);
      await expect(page.locator(elements.slideTitle)).toBeVisible();
      await expect(page.locator(elements.upNextThumbnail)).toBeVisible();

      // A thin line separates the commands from the notes.
      const bar = page.locator(elements.commandBar);
      await expect.soft(bar).toHaveCount(1);
      if (await bar.count()) {
        const border = await bar.evaluate((element) => {
          const style = getComputedStyle(element);
          return `${style.borderBottomWidth} ${style.borderBottomStyle}`;
        });
        expect.soft(border).toBe('1px solid');
      }

      // The counter, the font buttons and the pop-out share one 32 px line.
      const counter = await box(page, elements.counter);
      const fontButtons = await box(page, elements.headerActions);
      const popout = await box(page, elements.popout);
      for (const item of [counter, fontButtons, popout]) {
        expect.soft(Math.abs(item.height - 32)).toBeLessThanOrEqual(1);
        expect.soft(Math.abs(item.y - popout.y)).toBeLessThanOrEqual(1);
        expect.soft(Math.abs(item.y + item.height - (popout.y + popout.height))).toBeLessThanOrEqual(1);
      }

      // The pop-out sits right under the panel's minimize button.
      const minimize = await box(page, elements.minimize);
      expect.soft(Math.abs(popout.x + popout.width / 2 - (minimize.x + minimize.width / 2))).toBeLessThanOrEqual(1);

      // Counter, title and up next start on the same 16 px inset as the panel header.
      const panel = await box(page, elements.panel);
      for (const selector of [elements.counter, elements.slideTitle, elements.upNext]) {
        const item = await box(page, selector);
        expect.soft(Math.abs(item.x - (panel.x + 16)), selector).toBeLessThanOrEqual(1);
      }
    } finally {
      await session.end();
    }
  });

  test('keeps the commands in place while long notes scroll', async ({ page }) => {
    const session = await createAndJoinMeeting(page);
    try {
      await uploadPresentation(page, fixture);
      await openSpeakerNotesPanel(page);
      await expect(page.locator(elements.notesText)).toBeVisible();
      await setFontSize(page, 32);

      const content = page.locator(elements.notesContent);
      await expect.poll(() => content.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);

      const counterBefore = await box(page, elements.counter);
      await content.evaluate((element) => { element.scrollTop = element.scrollHeight; });
      await expect.poll(() => content.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
      expect(await box(page, elements.counter)).toEqual(counterBefore);

      const barBefore = await box(page, elements.commandBar);
      await content.evaluate((element) => { element.scrollTop = 0; });
      await content.evaluate((element) => { element.scrollTop = element.scrollHeight; });
      expect(await box(page, elements.commandBar)).toEqual(barBefore);
    } finally {
      await session.end();
    }
  });
});
