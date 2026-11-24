import { expect, test } from '@playwright/test';
import { DEFAULT_SETTINGS, readSettings, resetSettings, setSettings, storageFromWindow, STORAGE_KEY, validateSettings, writeSettings } from '../../src/settings/store';

const storage = (value: string | null = null) => ({ value, getItem: () => value, setItem(_key: string, next: string) { this.value = next; } });
test('uses defaults for missing, malformed, or unknown versions', () => {
  expect(readSettings(storage())).toEqual(DEFAULT_SETTINGS);
  expect(readSettings(storage('{'))).toEqual(DEFAULT_SETTINGS);
  expect(validateSettings({ version: 2, size: 20 })).toEqual(DEFAULT_SETTINGS);
});
test('validates fields independently and clamps integer sizes', () => {
  expect(validateSettings({ version: 1, family: 'Comic', size: 5, color: 'blue', extra: true })).toEqual({ family: 'default', size: 10, color: 'auto' });
  expect(validateSettings({ family: 'serif', size: 99, color: '#12aBcF' })).toEqual({ family: 'serif', size: 48, color: '#12aBcF' });
  expect(validateSettings({ size: 'x' })).toEqual(DEFAULT_SETTINGS);
});
test('survives blocked storage and keeps in-memory updates', () => {
  const blocked = { getItem() { throw new DOMException('blocked', 'SecurityError'); }, setItem() { throw new DOMException('blocked', 'SecurityError'); } };
  expect(readSettings(blocked)).toEqual(DEFAULT_SETTINGS);
  expect(() => writeSettings(blocked, { family: 'serif', size: 20, color: 'auto' })).not.toThrow();
  setSettings({ family: 'serif', size: 20, color: '#123456' });
  resetSettings();
  expect(STORAGE_KEY).toContain('.v1');
});
test('survives a localStorage property getter throwing SecurityError', () => {
  const blockedWindow = Object.defineProperty({}, 'localStorage', {
    get() { throw new DOMException('blocked', 'SecurityError'); },
  }) as { localStorage: Storage };
  expect(storageFromWindow(blockedWindow)).toBeNull();
});
