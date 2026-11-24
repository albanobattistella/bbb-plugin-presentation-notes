import { createHash } from 'crypto';
import { expect, Page } from '@playwright/test';

import { elements } from '../elements';

const credentials = () => {
  const server = process.env.BBB_URL;
  const secret = process.env.BBB_SECRET;
  if (!server || !secret) {
    throw new Error('BBB_URL and BBB_SECRET must be set to run the Playwright tests.');
  }

  const root = server.endsWith('/') ? server : `${server}/`;
  const api = root.endsWith('/bigbluebutton/') ? `${root}api/` : `${root}bigbluebutton/api/`;
  return { api, secret };
};

const apiUrl = (call: string, parameters: Record<string, string>): string => {
  const { api, secret } = credentials();
  const query = new URLSearchParams(parameters).toString();
  const checksum = createHash('sha256').update(`${call}${query}${secret}`).digest('hex');
  return `${api}${call}?${query}&checksum=${checksum}`;
};

const assertApiSuccess = async (url: string, operation: string): Promise<void> => {
  const response = await fetch(url);
  const body = await response.text();
  if (!response.ok || !body.includes('<returncode>SUCCESS</returncode>')) {
    throw new Error(`BBB ${operation} failed (${response.status}): ${body}`);
  }
};

export interface MeetingSession {
  end: () => Promise<void>;
  joinModerator: (page: Page, fullName: string) => Promise<void>;
  meetingId: string;
}

const join = async (page: Page, meetingId: string, password: string, fullName: string): Promise<void> => {
  await page.goto(apiUrl('join', {
    fullName,
    meetingID: meetingId,
    password,
    redirect: 'true',
  }), { waitUntil: 'networkidle' });
  await expect(page.locator('[data-test="joinAudio"]')).toBeVisible({ timeout: 90_000 });
  await page.keyboard.press('Escape');
};

export const createAndJoinMeeting = async (page: Page): Promise<MeetingSession> => {
  credentials();
  const meetingId = `speaker-notes-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const moderatorPassword = `mp-${Math.random().toString(36).slice(2)}`;
  const attendeePassword = `ap-${Math.random().toString(36).slice(2)}`;

  await assertApiSuccess(apiUrl('create', {
    attendeePW: attendeePassword,
    meetingID: meetingId,
    moderatorPW: moderatorPassword,
    name: 'Speaker notes header actions',
  }), 'create');

  await join(page, meetingId, moderatorPassword, 'Speaker Notes Presenter');

  return {
    meetingId,
    joinModerator: (moderatorPage, fullName) => join(moderatorPage, meetingId, moderatorPassword, fullName),
    end: async () => {
      await assertApiSuccess(apiUrl('end', {
        meetingID: meetingId,
        password: moderatorPassword,
      }), 'end');
    },
  };
};

export const uploadPresentation = async (page: Page, fixture: string): Promise<void> => {
  await page.locator('button[data-test="mediaAreaButton"]').click();
  await page.locator('div[data-test="managePresentations"]').click();
  const thumbnails = page.locator('button[data-test="presentationThumbnail"]');
  const before = await thumbnails.count();
  await page.locator('div#upload-modal input[type="file"]').setInputFiles(fixture);
  // Share stays disabled until the converted presentation is selected
  await expect(thumbnails).toHaveCount(before + 1, { timeout: 90_000 });
  await thumbnails.nth(before).click();
  await page.locator('button[data-test="sharePresentationButton"]').click();
};

export const openSpeakerNotesPanel = async (page: Page): Promise<void> => {
  await page.keyboard.press('Escape');
  const sidebarEntry = page.locator(elements.sidebarEntry);
  if (await sidebarEntry.count()) {
    await sidebarEntry.click();
  } else {
    await page.locator(elements.appsGallerySidebarButton).click({ force: true });
    await expect(page.locator(elements.appsGalleryTitle)).toBeVisible();
    await page.locator(elements.appsGalleryEntry).click({ force: true });
  }
  await expect(page.locator(elements.panel)).toBeVisible({ timeout: 60_000 });
};
