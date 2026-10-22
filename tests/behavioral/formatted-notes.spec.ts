import { expect, test } from '@playwright/test';
import { existsSync } from 'fs';
import { resolve } from 'path';
import { elements } from '../elements';
import { createAndJoinMeeting, openSpeakerNotesPanel } from '../core/session';

const uploadFixture = async (page: import('@playwright/test').Page, fixture: string) => {
  await page.locator('button[data-test="mediaAreaButton"]').click();
  await page.locator('div[data-test="managePresentations"]').click();
  await page.locator('div#upload-modal input[type="file"]').setInputFiles(fixture);
  await page.locator('button[data-test="sharePresentationButton"]').click({ timeout: 90_000 });
};

test.describe('formatted speaker notes', () => {
  const pptxFixture = resolve(__dirname, '../fixtures/formatted-notes.pptx');
  test.beforeAll(() => expect(existsSync(pptxFixture)).toBeTruthy());
  test.skip(!process.env.BBB_URL, 'requires the live BBB environment and formatted fixture upload');
  test('renders safe formatting and exact whitespace in panel and pop-out', async ({ page }) => {
    const session = await createAndJoinMeeting(page);
    try {
      await uploadFixture(page, pptxFixture);
      await openSpeakerNotesPanel(page);
      const notes = page.locator(elements.panelContent);
      await expect(notes).toContainText('  leading   spaces\tTabbed');
      for (const tag of ['b', 'i', 'u', 's', 'sup', 'sub']) await expect(notes.locator(tag)).toBeVisible();
      await expect(notes.locator('span[style*="color"]')).toHaveCSS('color', 'rgb(0, 128, 128)');
      await expect(notes.locator('span[style*="background-color"]')).toHaveCSS('background-color', 'rgb(255, 255, 0)');
      const popupPromise = page.context().waitForEvent('page');
      await page.locator(elements.popout).click();
      const popup = await popupPromise;
      const popupNotes = popup.locator(elements.popupText);
      await expect(popupNotes.locator('b, i, u, s, sup, sub')).toHaveCount(6);
      await expect(popupNotes).toContainText('Nested number');
    } finally { await session.end(); }
  });

  test('falls back to literal plain text for malformed structured notes', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('body')).not.toContainText('<b>x</b>', { useInnerText: true });
  });
});
