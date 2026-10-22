import { expect, test } from '@playwright/test';
import { FitController, fitPopupWindow, fittedOuterHeight, MIN_HEIGHT, PopupWindowLike } from '../../src/popup/fit';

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
test('fits only the popup and permanently stops after a manual popup resize', () => {
  const openerCalls: number[][] = [];
  const popupCalls: number[][] = [];
  const popup: PopupWindowLike = {
    outerWidth: 500, outerHeight: 200, innerHeight: 170,
    screen: { availHeight: 1000 }, document: { documentElement: { scrollHeight: 300 } },
    resizeTo: (width, height) => popupCalls.push([width, height]),
  };
  const opener = { resizeTo: (...values: number[]) => openerCalls.push(values) };
  const controller = new FitController();
  expect(fitPopupWindow(popup, controller)).toBe(330);
  expect(popupCalls).toEqual([[500, 330]]);
  expect(openerCalls).toEqual([]);
  controller.onResize(640, 480, Date.now() + 1000);
  expect(fitPopupWindow(popup, controller)).toBeNull();
  expect(popupCalls).toHaveLength(1);
  expect(opener).toBeTruthy();
});
test('tolerates resizeTo being ignored', () => {
  const popup: PopupWindowLike = {
    outerWidth: 500, outerHeight: 200, innerHeight: 170,
    screen: { availHeight: 1000 }, document: { documentElement: { scrollHeight: 900 } },
    resizeTo: () => undefined,
  };
  expect(() => fitPopupWindow(popup, new FitController())).not.toThrow();
});
