import { expect, Page, test } from '@playwright/test';
import { existsSync } from 'fs';
import { resolve } from 'path';
import { corruptObjectSpeakerNotesPayload } from '../core/corrupt-speaker-notes';
import { createAndJoinMeeting, openSpeakerNotesPanel, uploadPresentation } from '../core/session';
import { elements } from '../elements';

const fixture = resolve(__dirname, '../fixtures/formatted-notes.pptx');
const paragraphText = [
  'Bold Italic Underline Strike Superscript Subscript Direct Inherited Highlight',
  '  leading   spaces\tTabbed',
  'soft\nbreak',
  '',
  '◆ Bullet item',
  '3. Number three',
  'a) Nested number',
  '4. Number four',
];

const assertFormattedNotes = async (page: Page, selector: string): Promise<void> => {
  const notes = page.locator(selector);
  await expect(notes).toBeVisible();
  await expect(notes.locator('b')).toHaveText('Bold');
  await expect(notes.locator('i')).toHaveText('Italic');
  await expect(notes.locator('u')).toHaveText('Underline');
  await expect(notes.locator('s')).toHaveText('Strike');
  await expect(notes.locator('sup')).toHaveText('Superscript');
  await expect(notes.locator('sub')).toHaveText('Subscript');
  await expect(notes.locator('span', { hasText: 'Direct' })).toHaveCSS('color', 'rgb(0, 128, 128)');
  await expect(notes.locator('span', { hasText: 'Highlight' })).toHaveCSS('background-color', 'rgb(255, 255, 0)');
  expect(await notes.locator(':scope > div').allTextContents()).toEqual(paragraphText);
  expect(await notes.locator(':scope > div').nth(3).evaluate((node) => node.getBoundingClientRect().height)).toBeGreaterThan(0);
  await expect(notes.locator(':scope > div', { hasText: 'Nested number' })).toHaveCSS('text-indent', /-/);
};

const corruptStructuredPayloads = async (page: Page, onTransform: (count: number) => void): Promise<void> => {
  await page.routeWebSocket(/graphql/, (socket) => {
    const server = socket.connectToServer();
    server.onMessage((message) => {
      if (typeof message !== 'string') {
        socket.send(message);
        return;
      }
      const result = corruptObjectSpeakerNotesPayload(message);
      onTransform(result.transformed);
      socket.send(result.message);
    });
    socket.onMessage((message) => server.send(message));
  });
};

test.describe('formatted speaker notes', () => {
  test.beforeAll(() => expect(existsSync(fixture)).toBeTruthy());
  test.skip(!process.env.BBB_URL || !process.env.BBB_SECRET, 'requires BBB credentials');

  test('renders every format, exact whitespace, lists, and deck colors in panel and popup', async ({ page }) => {
    const session = await createAndJoinMeeting(page);
    try {
      await uploadPresentation(page, fixture);
      await openSpeakerNotesPanel(page);
      await assertFormattedNotes(page, elements.panelContent);
      const popupPromise = page.waitForEvent('popup');
      await page.locator(elements.popout).click();
      const popup = await popupPromise;
      await assertFormattedNotes(popup, elements.popupText);
    } finally {
      await session.end();
    }
  });

  test('falls back to literal plain text for a genuinely malformed structured payload', async ({ page }) => {
    let transformed = 0;
    await corruptStructuredPayloads(page, (count) => { transformed += count; });
    const session = await createAndJoinMeeting(page);
    try {
      await uploadPresentation(page, fixture);
      await openSpeakerNotesPanel(page);
      await expect.poll(() => transformed).toBeGreaterThan(0);
      await expect(page.locator(elements.panelContent)).toContainText('Bold Italic Underline');
      await expect(page.locator(elements.panelContent).locator('b, i, u, s, sup, sub')).toHaveCount(0);
      const popupPromise = page.waitForEvent('popup');
      await page.locator(elements.popout).click();
      const popup = await popupPromise;
      await expect(popup.locator(elements.popupText)).toContainText('Bold Italic Underline');
      await expect(popup.locator(elements.popupText).locator('b, i, u, s, sup, sub')).toHaveCount(0);
    } finally {
      await session.end();
    }
  });
});
