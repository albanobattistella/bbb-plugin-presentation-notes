export const MIN_HEIGHT = 160;
export const MIN_WIDTH = 320;
export const WIDTH_RATIO = 0.4;
export const RESIZE_TOLERANCE = 6;
export const OWN_RESIZE_WINDOW_MS = 500;

export const fittedOuterWidth = (contentWidth: number, chromeWidth: number, availableWidth: number): number => (
  Math.min(Math.floor(availableWidth * WIDTH_RATIO), Math.max(MIN_WIDTH, Math.ceil(contentWidth + Math.max(0, chromeWidth))))
);

export const fittedOuterHeight = (contentHeight: number, chromeHeight: number, availableHeight: number): number => (
  Math.min(availableHeight, Math.max(MIN_HEIGHT, Math.ceil(contentHeight + Math.max(0, chromeHeight))))
);

export interface ExpectedResize { width: number; height: number; until: number }
export const isOwnResize = (expected: ExpectedResize | null, width: number, height: number, now: number): boolean => Boolean(
  expected && now <= expected.until && Math.abs(expected.width - width) <= RESIZE_TOLERANCE && Math.abs(expected.height - height) <= RESIZE_TOLERANCE
);

export class FitController {
  private expected: ExpectedResize | null = null;
  private settled = false;
  private userResized = false;
  shouldFit(): boolean { return !this.userResized; }
  markSettled(): void { this.settled = true; }
  record(width: number, height: number, now = Date.now()): void {
    this.settled = true;
    this.expected = { width, height, until: now + OWN_RESIZE_WINDOW_MS };
  }
  onResize(width: number, height: number, now = Date.now(), settled = true): 'own' | 'user' | 'settling' | 'ready' {
    if (!this.settled) {
      if (!settled) return 'settling';
      this.settled = true;
      return 'ready';
    }
    if (isOwnResize(this.expected, width, height, now)) return 'own';
    this.userResized = true; return 'user';
  }
}

export interface PopupWindowLike {
  outerWidth: number;
  outerHeight: number;
  innerWidth: number;
  innerHeight: number;
  screen: { availWidth: number; availHeight: number };
  opener?: {
    outerWidth?: number;
    outerHeight?: number;
    screen: { availWidth: number; availHeight: number };
  } | null;
  document: {
    documentElement: { scrollHeight: number };
    getElementById?(id: string): {
      scrollWidth: number;
      scrollHeight: number;
      style: { width: string; height: string };
      querySelector?(selector: string): {
        clientHeight: number;
        scrollHeight: number;
        style?: { height: string };
      } | null;
    } | null;
  };
  resizeTo(width: number, height: number): void;
}

export interface FittedPopupSize { width: number; height: number }

export const isSettledWindowGeometry = (popup: PopupWindowLike): boolean => {
  const { outerWidth, outerHeight, innerWidth, innerHeight } = popup;
  if (outerWidth <= 0 || outerHeight <= 0 || innerWidth <= 0 || innerHeight <= 0) return false;
  if (innerWidth > outerWidth || innerHeight > outerHeight) return false;
  if (outerWidth - innerWidth > Math.max(RESIZE_TOLERANCE, outerWidth * 0.25)) return false;
  const openerWidth = popup.opener?.outerWidth;
  const openerHeight = popup.opener?.outerHeight;
  return !(openerWidth && openerHeight
    && Math.abs(openerWidth - outerWidth) <= RESIZE_TOLERANCE
    && Math.abs(openerHeight - outerHeight) <= RESIZE_TOLERANCE);
};

export const fitPopupWindow = (popup: PopupWindowLike, controller: FitController): FittedPopupSize | null => {
  if (!controller.shouldFit()) return null;
  if (!isSettledWindowGeometry(popup)) return null;
  controller.markSettled();
  const root = popup.document.getElementById?.('presentation-notes-popup-root');
  const availableScreen = popup.opener?.screen ?? popup.screen;
  const chromeWidth = Math.max(0, popup.outerWidth - popup.innerWidth);
  let contentHeight = popup.document.documentElement.scrollHeight;
  let contentWidth = popup.innerWidth;
  if (root) {
    const previousWidth = root.style.width;
    const panel = root.querySelector?.('[data-test="speaker-notes-popup"]');
    const previousPanelHeight = panel?.style?.height;
    root.style.height = 'auto';
    if (panel?.style) panel.style.height = 'auto';
    root.style.width = 'max-content';
    contentWidth = root.scrollWidth;
    const width = fittedOuterWidth(contentWidth, chromeWidth, availableScreen.availWidth);
    root.style.width = `${Math.max(0, width - chromeWidth)}px`;
    const content = root.querySelector?.('[data-test="speaker-notes-popup-content"]');
    const hiddenContentHeight = content ? Math.max(0, content.scrollHeight - content.clientHeight) : 0;
    contentHeight = root.scrollHeight + hiddenContentHeight;
    root.style.width = previousWidth;
    if (panel?.style) panel.style.height = previousPanelHeight ?? '';
    root.style.height = '100vh';
  }
  const width = fittedOuterWidth(contentWidth, chromeWidth, availableScreen.availWidth);
  const height = fittedOuterHeight(
    contentHeight,
    popup.outerHeight - popup.innerHeight,
    availableScreen.availHeight,
  );
  controller.record(width, height);
  try { popup.resizeTo(width, height); } catch { /* Scripted resizing may be denied. */ }
  return { width, height };
};
