import { expect, test } from '@playwright/test';
import {
  canDecrease, canIncrease, DEFAULT_FONT_SIZE, decreaseFontSize, FONT_SIZE_STEP, getSnapshot, increaseFontSize,
  MAX_FONT_SIZE, MIN_FONT_SIZE, readFontSize, setFontSize, storageFromWindow, STORAGE_KEY, validateFontSize, writeFontSize,
} from '../../src/settings/store';

const storage = (value: string | null = null) => ({ value, getItem: () => value, setItem(_key: string, next: string) { this.value = next; } });

test('reads the saved size and ignores the old family and color fields', () => {
  expect(readFontSize(storage())).toBe(DEFAULT_FONT_SIZE);
  expect(readFontSize(storage('{'))).toBe(DEFAULT_FONT_SIZE);
  expect(readFontSize(storage('{"version":1,"family":"serif","size":20,"color":"#123456"}'))).toBe(20);
  expect(readFontSize(storage('{"version":2,"size":20}'))).toBe(DEFAULT_FONT_SIZE);
});
test('clamps sizes to the supported range and rejects non-integers', () => {
  expect(validateFontSize(4)).toBe(MIN_FONT_SIZE);
  expect(validateFontSize(99)).toBe(MAX_FONT_SIZE);
  expect(validateFontSize(15.5)).toBe(DEFAULT_FONT_SIZE);
  expect(validateFontSize('20')).toBe(DEFAULT_FONT_SIZE);
  expect([MIN_FONT_SIZE, DEFAULT_FONT_SIZE, MAX_FONT_SIZE, FONT_SIZE_STEP]).toEqual([10, 14, 32, 2]);
});
test('steps the size and stops at the limits', () => {
  setFontSize(DEFAULT_FONT_SIZE);
  increaseFontSize();
  expect(getSnapshot()).toBe(16);
  decreaseFontSize();
  decreaseFontSize();
  expect(getSnapshot()).toBe(12);
  setFontSize(MAX_FONT_SIZE);
  expect(canIncrease(getSnapshot())).toBe(false);
  increaseFontSize();
  expect(getSnapshot()).toBe(MAX_FONT_SIZE);
  setFontSize(MIN_FONT_SIZE);
  expect(canDecrease(getSnapshot())).toBe(false);
  decreaseFontSize();
  expect(getSnapshot()).toBe(MIN_FONT_SIZE);
  setFontSize(DEFAULT_FONT_SIZE);
});
test('survives blocked storage and keeps the in-memory size', () => {
  const blocked = { getItem() { throw new DOMException('blocked', 'SecurityError'); }, setItem() { throw new DOMException('blocked', 'SecurityError'); } };
  expect(readFontSize(blocked)).toBe(DEFAULT_FONT_SIZE);
  expect(() => writeFontSize(blocked, 20)).not.toThrow();
  const blockedWindow = Object.defineProperty({}, 'localStorage', {
    get() { throw new DOMException('blocked', 'SecurityError'); },
  }) as { localStorage: Storage };
  expect(storageFromWindow(blockedWindow)).toBeNull();
  expect(STORAGE_KEY).toBe('bbb-plugin-presentation-notes.settings.v1');
});
