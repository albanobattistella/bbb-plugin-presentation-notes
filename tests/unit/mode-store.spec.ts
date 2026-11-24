import { expect, test } from '@playwright/test';
import { getSnapshot, setMode, subscribe } from '../../src/notes-view/modeStore';

test('starts on the current slide and notifies both surfaces on change', () => {
  expect(getSnapshot()).toBe('current');
  let calls = 0;
  const unsubscribe = subscribe(() => { calls += 1; });
  setMode('next');
  expect(getSnapshot()).toBe('next');
  setMode('next');
  expect(calls).toBe(1);
  setMode('current');
  expect(calls).toBe(2);
  unsubscribe();
});
