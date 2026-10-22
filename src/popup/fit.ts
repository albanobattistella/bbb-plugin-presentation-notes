export const MIN_HEIGHT = 160;
export const FIT_RATIO = 0.7;
export const RESIZE_TOLERANCE = 6;
export const OWN_RESIZE_WINDOW_MS = 500;

export const fittedOuterHeight = (contentHeight: number, chromeHeight: number, availableHeight: number): number => (
  Math.min(Math.floor(availableHeight * FIT_RATIO), Math.max(MIN_HEIGHT, Math.ceil(contentHeight + Math.max(0, chromeHeight))))
);

export interface ExpectedResize { width: number; height: number; until: number }
export const isOwnResize = (expected: ExpectedResize | null, width: number, height: number, now: number): boolean => Boolean(
  expected && now <= expected.until && Math.abs(expected.width - width) <= RESIZE_TOLERANCE && Math.abs(expected.height - height) <= RESIZE_TOLERANCE
);

export class FitController {
  private expected: ExpectedResize | null = null;
  private userResized = false;
  shouldFit(): boolean { return !this.userResized; }
  record(width: number, height: number, now = Date.now()): void { this.expected = { width, height, until: now + OWN_RESIZE_WINDOW_MS }; }
  onResize(width: number, height: number, now = Date.now()): 'own' | 'user' {
    if (isOwnResize(this.expected, width, height, now)) { this.expected = null; return 'own'; }
    this.userResized = true; return 'user';
  }
}

export interface PopupWindowLike {
  outerWidth: number;
  outerHeight: number;
  innerHeight: number;
  screen: { availHeight: number };
  document: {
    documentElement: { scrollHeight: number };
    getElementById?(id: string): { scrollHeight: number } | null;
  };
  resizeTo(width: number, height: number): void;
}

export const fitPopupWindow = (popup: PopupWindowLike, controller: FitController): number | null => {
  if (!controller.shouldFit()) return null;
  const contentHeight = popup.document.getElementById?.('presentation-notes-popup-root')?.scrollHeight
    ?? popup.document.documentElement.scrollHeight;
  const height = fittedOuterHeight(
    contentHeight,
    popup.outerHeight - popup.innerHeight,
    popup.screen.availHeight,
  );
  controller.record(popup.outerWidth, height);
  try { popup.resizeTo(popup.outerWidth, height); } catch { /* Scripted resizing may be denied. */ }
  return height;
};
