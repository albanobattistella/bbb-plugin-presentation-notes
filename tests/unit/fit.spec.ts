import { expect, test } from '@playwright/test';
import { FitController, fitPopupWindow, fittedOuterHeight, fittedOuterWidth, isSettledWindowGeometry, MIN_HEIGHT, MIN_WIDTH, PopupWindowLike } from '../../src/popup/fit';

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
test('treats repeated matching events as one requested resize', () => {
  const controller = new FitController();
  controller.record(718, 1080, 1000);
  expect(controller.onResize(718, 1080, 1100)).toBe('own');
  expect(controller.onResize(718, 1080, 1280)).toBe('own');
  expect(controller.shouldFit()).toBeTruthy();
  expect(controller.onResize(600, 620, 1600)).toBe('user');
  expect(controller.shouldFit()).toBeFalsy();
});
test('waits through zero and stale opener geometry before the first fit', () => {
  const calls: number[][] = [];
  const popup: PopupWindowLike = {
    outerWidth: 0, outerHeight: 0, innerWidth: 320, innerHeight: 160,
    screen: { availWidth: 1920, availHeight: 1080 },
    opener: { outerWidth: 1144, outerHeight: 1080, screen: { availWidth: 1920, availHeight: 1080 } },
    document: {
      documentElement: { scrollHeight: 110 },
      getElementById: () => ({
        scrollWidth: 320,
        scrollHeight: 125,
        style: { width: '', height: '' },
        querySelector: () => ({ clientHeight: 93, scrollHeight: 110, style: { height: '' } }),
      }),
    },
    resizeTo: (width, height) => calls.push([width, height]),
  };
  const controller = new FitController();

  expect(isSettledWindowGeometry(popup)).toBeFalsy();
  expect(fitPopupWindow(popup, controller)).toBeNull();
  expect(controller.onResize(0, 0, 1000, false)).toBe('settling');

  popup.outerWidth = 1144; popup.outerHeight = 1080;
  expect(isSettledWindowGeometry(popup)).toBeFalsy();
  expect(controller.onResize(1144, 1080, 1100, false)).toBe('settling');

  popup.outerHeight = 1055; popup.innerWidth = 1144; popup.innerHeight = 1020;
  expect(isSettledWindowGeometry(popup)).toBeTruthy();
  expect(controller.onResize(1144, 1055, 1200, true)).toBe('ready');
  expect(fitPopupWindow(popup, controller)).toEqual({ width: 320, height: 177 });
  expect(calls).toEqual([[320, 177]]);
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
  expect(fitPopupWindow(popup, controller)).toEqual({ width: 620, height: 1200 });
  controller.onResize(620, 1200);
  contentHeight = 100;
  expect(fitPopupWindow(popup, controller)).toEqual({ width: 620, height: 200 });
  expect(calls).toEqual([[620, 1200], [620, 200]]);
  expect(style.width).toBe('');
  expect(style.height).toBe('100vh');
  expect(panelStyle.height).toBe('');
});

test('refits the settings cycle until a manual resize takes precedence', () => {
  let naturalHeight = 120;
  let notesHeight = 80;
  let notesClientHeight = 80;
  const rootStyle = { width: '', height: '' };
  const panelStyle = { height: '' };
  const calls: number[][] = [];
  const controller = new FitController();
  const popup: PopupWindowLike = {
    outerWidth: 320,
    outerHeight: 160,
    innerWidth: 320,
    innerHeight: 160,
    screen: { availWidth: 320, availHeight: 160 },
    opener: { screen: { availWidth: 1440, availHeight: 900 } },
    document: {
      documentElement: { scrollHeight: 160 },
      getElementById: () => ({
        scrollWidth: 320,
        get scrollHeight() { return naturalHeight; },
        style: rootStyle,
        querySelector: () => ({ clientHeight: notesClientHeight, scrollHeight: notesHeight, style: panelStyle }),
      }),
    },
    resizeTo: (width, height) => {
      calls.push([width, height]);
      popup.outerWidth = width;
      popup.innerWidth = width;
      popup.outerHeight = height;
      popup.innerHeight = height;
      notesClientHeight = Math.max(0, height - (naturalHeight - notesHeight));
      controller.onResize(width, height);
    },
  };

  fitPopupWindow(popup, controller);
  expect(calls.at(-1)).toEqual([320, 160]);

  naturalHeight = 332;
  notesHeight = 109;
  fitPopupWindow(popup, controller);
  expect(calls.at(-1)).toEqual([320, 332]);
  expect(notesHeight).toBeLessThanOrEqual(notesClientHeight);

  naturalHeight = 120;
  notesHeight = 80;
  fitPopupWindow(popup, controller);
  expect(calls.at(-1)).toEqual([320, 160]);

  naturalHeight = 1200;
  notesHeight = 1000;
  fitPopupWindow(popup, controller);
  expect(calls.at(-1)).toEqual([320, 900]);
  expect(notesHeight).toBeGreaterThan(notesClientHeight);

  controller.onResize(480, 400, Date.now() + 1000);
  const callsBeforeToggles = calls.length;
  naturalHeight = 332;
  expect(fitPopupWindow(popup, controller)).toBeNull();
  naturalHeight = 120;
  expect(fitPopupWindow(popup, controller)).toBeNull();
  expect(calls).toHaveLength(callsBeforeToggles);
});
