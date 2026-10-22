import { expect, test } from '@playwright/test';
import { parseStructuredNotes } from '../../src/notes-renderer/parse';

test('falls back for missing, malformed, or unsupported structured notes', () => {
  expect(parseStructuredNotes('')).toBeNull();
  expect(parseStructuredNotes('{')).toBeNull();
  expect(parseStructuredNotes('{"version":2,"paragraphs":[]}')).toBeNull();
  expect(parseStructuredNotes('{"paragraphs":[]}')).toBeNull();
});

test('keeps text while dropping unsafe colors and unknown fields', () => {
  const value = parseStructuredNotes(JSON.stringify({ version: 1, extra: true, paragraphs: [{ level: 0, extra: true, list: null, runs: [{ text: '<b>x</b>', color: 'url(x)', highlight: '#12aBcF', extra: true }] }] }));
  expect(value?.paragraphs[0].runs[0]).toEqual({ text: '<b>x</b>', highlight: '#12aBcF' });
  for (const color of ['red', '#fff', '#12345G']) {
    expect(parseStructuredNotes(JSON.stringify({ version: 1, paragraphs: [{ runs: [{ text: 'x', color }] }] }))?.paragraphs[0].runs[0]).toEqual({ text: 'x' });
  }
});
