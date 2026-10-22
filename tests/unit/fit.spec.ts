import { expect, test } from '@playwright/test';
import { FitController, fittedOuterHeight, MIN_HEIGHT } from '../../src/popup/fit';

test('clamps fitted height at minimum, content height, and screen cap', () => {
  expect(fittedOuterHeight(20, 30, 1000)).toBe(MIN_HEIGHT);
  expect(fittedOuterHeight(300, 40, 1000)).toBe(340);
  expect(fittedOuterHeight(900, 40, 1000)).toBe(700);
});
test('distinguishes matching own resizes from user resizes', () => {
  const own = new FitController(); own.record(500, 300, 1000);
  expect(own.onResize(503, 297, 1200)).toBe('own'); expect(own.shouldFit()).toBeTruthy();
  const user = new FitController(); user.record(500, 300, 1000);
  expect(user.onResize(650, 450, 1600)).toBe('user'); expect(user.shouldFit()).toBeFalsy();
});
