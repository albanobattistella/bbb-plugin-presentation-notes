import { expect, test } from '@playwright/test';
import { FitController, fitPopupWindow, fittedOuterHeight, fittedOuterWidth, MIN_HEIGHT, MIN_WIDTH, PopupWindowLike } from '../../src/popup/fit';

test('clamps fitted size at its minimums, content size, and screen caps', () => {
  expect(fittedOuterWidth(20, 20, 1000)).toBe(MIN_WIDTH);
  expect(fittedOuterWidth(350, 20, 1000)).toBe(370);
  expect(fittedOuterWidth(900, 20, 1000)).toBe(400);
  expect(fittedOuterHeight(20, 30, 1000)).toBe(MIN_HEIGHT);
  expect(fittedOuterHeight(300, 40, 1000)).toBe(340);
  expect(fittedOuterHeight(1100, 40, 1000)).toBe(1000);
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
    outerWidth: 500, outerHeight: 200, innerWidth: 480, innerHeight: 170,
    screen: { availWidth: 1200, availHeight: 1000 }, document: { documentElement: { scrollHeight: 300 } },
    resizeTo: (width, height) => popupCalls.push([width, height]),
  };
  const opener = { resizeTo: (...values: number[]) => openerCalls.push(values) };
  const controller = new FitController();
  expect(fitPopupWindow(popup, controller)).toEqual({ width: 480, height: 330 });
  expect(popupCalls).toEqual([[480, 330]]);
  expect(openerCalls).toEqual([]);
  controller.onResize(640, 480, Date.now() + 1000);
  expect(fitPopupWindow(popup, controller)).toBeNull();
  expect(popupCalls).toHaveLength(1);
  expect(opener).toBeTruthy();
});
test('tolerates resizeTo being ignored', () => {
  const popup: PopupWindowLike = {
    outerWidth: 500, outerHeight: 200, innerWidth: 480, innerHeight: 170,
    screen: { availWidth: 1200, availHeight: 1000 }, document: { documentElement: { scrollHeight: 900 } },
    resizeTo: () => undefined,
  };
  expect(() => fitPopupWindow(popup, new FitController())).not.toThrow();
});
test('measures natural content against the opener screen so long notes can later shrink', () => {
  let contentHeight = 900;
  const style = { width: '', height: '' };
  const panelStyle = { height: '' };
  const calls: number[][] = [];
  const popup: PopupWindowLike = {
    outerWidth: 500, outerHeight: 700, innerWidth: 480, innerHeight: 670,
    screen: { availWidth: 1200, availHeight: 1000 },
    opener: { screen: { availWidth: 1600, availHeight: 1200 } },
    document: {
      documentElement: { scrollHeight: 670 },
      getElementById: () => ({
        scrollWidth: 600,
        get scrollHeight() { return contentHeight + 70; },
        style,
        querySelector: (selector) => selector.includes('speaker-notes-popup"')
          ? { clientHeight: 670, scrollHeight: contentHeight + 70, style: panelStyle }
          : { clientHeight: 600, scrollHeight: contentHeight },
      }),
    },
    resizeTo: (width, height) => calls.push([width, height]),
  };
  const controller = new FitController();
  expect(fitPopupWindow(popup, controller)).toEqual({ width: 620, height: 1000 });
  controller.onResize(620, 1000);
  contentHeight = 100;
  expect(fitPopupWindow(popup, controller)).toEqual({ width: 620, height: 200 });
  expect(calls).toEqual([[620, 1000], [620, 200]]);
  expect(style.width).toBe('');
  expect(style.height).toBe('100vh');
  expect(panelStyle.height).toBe('');
});
