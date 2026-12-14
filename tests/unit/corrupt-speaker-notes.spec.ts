import { expect, test } from '@playwright/test';
import { corruptObjectSpeakerNotesPayload } from '../core/corrupt-speaker-notes';

test('corrupts an object-valued speakerNotesJson in a GraphQL subscription payload', () => {
  const message = JSON.stringify({
    type: 'next',
    id: 'speaker-notes',
    payload: {
      data: {
        pres_page_speakerNotes: [{
          pageId: 'page-1',
          speakerNotes: 'Bold plain text',
          speakerNotesJson: {
            version: 1,
            paragraphs: [{ level: 0, list: null, runs: [{ text: 'Bold', bold: true }] }],
          },
        }],
      },
    },
  });

  const result = corruptObjectSpeakerNotesPayload(message);
  expect(result.transformed).toBe(1);
  expect(JSON.parse(result.message).payload.data.pres_page_speakerNotes[0].speakerNotesJson).toBe('{');
});

test('leaves non-JSON and non-matching GraphQL messages unchanged', () => {
  for (const message of ['not-json', JSON.stringify({ type: 'ping' })]) {
    expect(corruptObjectSpeakerNotesPayload(message)).toEqual({ message, transformed: 0 });
  }
});
