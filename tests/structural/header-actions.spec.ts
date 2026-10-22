import { expect, test } from '@playwright/test';

import { createAndJoinMeeting, openSpeakerNotesPanel } from '../core/session';
import { elements } from '../elements';

test('shows only the disabled standard pop-out action', async ({ page }) => {
  const session = await createAndJoinMeeting(page);
  try {
    await openSpeakerNotesPanel(page);

    await expect(page.locator(elements.expand)).toHaveCount(0);
    const actions = page.locator(elements.headerActions);
    await expect(actions.locator('button')).toHaveCount(1);

    const popout = actions.locator(elements.popout);
    const icon = popout.locator('i.icon-bbb-popout_window');
    await expect(popout).toHaveCount(1);
    await expect(icon).toHaveCount(1);
    await expect(popout).not.toContainText('▣');
    await expect(popout).toBeDisabled();

    const iconStyle = await icon.evaluate((element) => ({
      content: getComputedStyle(element, '::before').content,
      fontFamily: getComputedStyle(element).fontFamily,
    }));
    expect(iconStyle.fontFamily).toContain('bbb-icons');
    expect(iconStyle.content).toBe(JSON.stringify('\ue956'));
  } finally {
    await session.end();
  }
});
