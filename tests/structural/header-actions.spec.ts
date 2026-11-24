import { expect, test } from '@playwright/test';

import { createAndJoinMeeting, openSpeakerNotesPanel } from '../core/session';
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
