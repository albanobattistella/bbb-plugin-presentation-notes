import { expect, test } from '@playwright/test';
import { slideStepForKey } from '../../src/navigation/keyboard';

test('maps arrow and page keys to slide steps', () => {
  expect(slideStepForKey('ArrowRight', 'BODY')).toBe(1);
  expect(slideStepForKey('PageDown', 'DIV')).toBe(1);
  expect(slideStepForKey('ArrowLeft', 'BODY')).toBe(-1);
  expect(slideStepForKey('PageUp', 'BUTTON')).toBe(-1);
});

test('ignores other keys and keys typed in form fields', () => {
  expect(slideStepForKey('ArrowUp', 'BODY')).toBe(0);
  expect(slideStepForKey('Enter', 'BODY')).toBe(0);
  expect(slideStepForKey('ArrowRight', 'INPUT')).toBe(0);
  expect(slideStepForKey('PageDown', 'SELECT')).toBe(0);
  expect(slideStepForKey('ArrowLeft', 'TEXTAREA')).toBe(0);
  expect(slideStepForKey('ArrowLeft', 'DIV', true)).toBe(0);
});
