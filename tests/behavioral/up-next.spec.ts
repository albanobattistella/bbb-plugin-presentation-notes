import { expect, Page, test } from '@playwright/test';
import { resolve } from 'path';
import { elements } from '../elements';
import { createAndJoinMeeting, openSpeakerNotesPanel, uploadPresentation } from '../core/session';

const fixture = resolve(__dirname, '../fixtures/formatted-notes.pptx');
const slideSelect = 'select[data-test="skipSlide"]';
const meetingSlide = (page: Page) => page.locator(slideSelect).inputValue();
const thirdTitle = 'Large message slides with three callouts. Lorem ipsum dolor sit amet, consectetur adipiscing elit.';

test.describe('slide indicator, title and up next', () => {
  test.skip(!process.env.BBB_URL || !process.env.BBB_SECRET, 'requires BBB credentials');

  test('shows the slide title above the notes, or only the slide indicator when there is no title', async ({ page }) => {
    const session = await createAndJoinMeeting(page);
    try {
      // The default PDF has no title data
      await openSpeakerNotesPanel(page);
      await expect(page.locator(elements.counter)).toHaveText(/^Slide 1 of \d+$/);
      await expect(page.locator(elements.slideTitle)).toHaveCount(0);

      await uploadPresentation(page, fixture);
      await expect(page.locator(slideSelect).locator('option')).toHaveCount(11);
      await expect(page.locator(elements.slideTitle)).toHaveText('Team Project Kickoff Session');
      await expect(page.locator(elements.counter)).toHaveText('Slide 1 of 11');
      await expect(page.locator(elements.counter)).toHaveCSS('text-transform', 'uppercase');

      await page.locator(slideSelect).selectOption('2');
      await expect(page.locator(elements.counter)).toHaveText('Slide 2 of 11');
      await expect(page.locator(elements.slideTitle)).toHaveText('Today’s Agenda');
    } finally { await session.end(); }
  });

  test('the footer always shows the next slide, follows the meeting and ends on the last slide', async ({ page }) => {
    const session = await createAndJoinMeeting(page);
    try {
      await uploadPresentation(page, fixture);
      await expect(page.locator(slideSelect).locator('option')).toHaveCount(11);
      await openSpeakerNotesPanel(page);
      await expect(page.locator('[data-test="speaker-notes-mode"]')).toHaveCount(0);

      await expect(page.locator(elements.upNextLabel)).toHaveText('Up next');
      await expect(page.locator(elements.upNextTitle)).toHaveText('Today’s Agenda');
      await expect(page.locator(elements.upNextThumbnail)).toHaveAttribute('src', /\/thumbnail\/2(\?|$)/);
      expect(await meetingSlide(page)).toBe('1');

      await page.locator(elements.next).click();
      await expect.poll(() => meetingSlide(page)).toBe('2');
      await expect(page.locator(elements.upNextTitle)).toHaveText(thirdTitle);
      await expect(page.locator(elements.upNextThumbnail)).toHaveAttribute('src', /\/thumbnail\/3(\?|$)/);

      await expect(page.locator(elements.previous)).toBeEnabled();
      await page.locator(elements.previous).click();
      await expect.poll(() => meetingSlide(page)).toBe('1');

      await page.locator(slideSelect).selectOption('11');
      await expect(page.locator(elements.upNextTitle)).toHaveText('This is the last slide.');
      await expect(page.locator(elements.upNextThumbnail)).toHaveCount(0);
      await expect(page.locator(elements.next)).toBeDisabled();

      // The pop-out shows the same footer
      const popupPromise = page.waitForEvent('popup');
      await page.locator(elements.popout).click();
      const popup = await popupPromise;
      await popup.setViewportSize({ width: 560, height: 700 });
      await expect(popup.locator(elements.popupUpNextTitle)).toHaveText('This is the last slide.');
      await page.locator(slideSelect).selectOption('2');
      await expect(popup.locator(elements.popupUpNextTitle)).toHaveText(thirdTitle);
      await expect(popup.locator(elements.popupUpNextThumbnail)).toHaveAttribute('src', /\/thumbnail\/3(\?|$)/);
    } finally { await session.end(); }
  });
});
