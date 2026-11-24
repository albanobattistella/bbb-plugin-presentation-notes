import { expect, Page, test } from '@playwright/test';
import { resolve } from 'path';
import { elements } from '../elements';
import { createAndJoinMeeting, openSpeakerNotesPanel, uploadPresentation } from '../core/session';

const fixture = resolve(__dirname, '../fixtures/formatted-notes.pptx');
const slideSelect = 'select[data-test="skipSlide"]';
const meetingSlide = (page: Page) => page.locator(slideSelect).inputValue();

test.describe('slide title and next-slide notes', () => {
  test.skip(!process.env.BBB_URL || !process.env.BBB_SECRET, 'requires BBB credentials');

  test('shows the slide title above the notes, or only the slide number when there is no title', async ({ page }) => {
    const session = await createAndJoinMeeting(page);
    try {
      // The default PDF has no title data: only the slide number is shown
      await openSpeakerNotesPanel(page);
      await expect(page.locator(elements.slideLabel)).toHaveText('Slide 1');
      await expect(page.locator(elements.slideTitle)).toHaveCount(0);

      await uploadPresentation(page, fixture);
      await expect(page.locator(slideSelect).locator('option')).toHaveCount(11);
      await expect(page.locator(elements.slideTitle)).toHaveText('Team Project Kickoff Session');
      await expect(page.locator(elements.slideLabel)).toHaveText('Slide 1');

      await page.locator(slideSelect).selectOption('2');
      await expect(page.locator(elements.slideLabel)).toHaveText('Slide 2');
      await expect(page.locator(elements.slideTitle)).toHaveText('Today\u2019s Agenda');

      await page.locator(slideSelect).selectOption('3');
      await expect(page.locator(elements.slideTitle)).toHaveText(
        'Large message slides with three callouts. Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
      );
    } finally { await session.end(); }
  });

  test('Next shows the following slide in both surfaces without moving the meeting', async ({ page }) => {
    const session = await createAndJoinMeeting(page);
    try {
      await uploadPresentation(page, fixture);
      await openSpeakerNotesPanel(page);
      await expect(page.locator(elements.modeCurrent)).toHaveAttribute('aria-pressed', 'true');

      const popupPromise = page.waitForEvent('popup');
      await page.locator(elements.popout).click();
      const popup = await popupPromise;
      await popup.setViewportSize({ width: 560, height: 700 });
      await expect(popup.locator(elements.popupSlideTitle)).toHaveText('Team Project Kickoff Session');

      await popup.locator(elements.popupModeNext).click();
      await expect(popup.locator(elements.popupSlideLabel)).toHaveText('Next slide 2');
      await expect(popup.locator(elements.popupModeNext)).toHaveAttribute('aria-pressed', 'true');
      expect(await meetingSlide(page)).toBe('1');

      // The next notes follow the meeting slide
      await page.locator(slideSelect).selectOption('2');
      await expect(popup.locator(elements.popupSlideLabel)).toHaveText('Next slide 3');
      await expect(popup.locator(elements.popupSlideTitle)).toHaveText(
        'Large message slides with three callouts. Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
      );

      // The mode is shared with the side panel
      await popup.locator(elements.popupBringBack).click();
      await expect(page.locator(elements.modeNext)).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator(elements.slideLabel)).toHaveText('Next slide 3');

      const total = (await page.locator(slideSelect).locator('option').count()).toString();
      await page.locator(slideSelect).selectOption(total);
      await expect(page.locator(elements.lastSlide)).toHaveText('This is the last slide.');

      await page.locator(elements.modeCurrent).click();
      await expect(page.locator(elements.slideLabel)).toHaveText(`Slide ${total}`);
    } finally { await session.end(); }
  });
});
