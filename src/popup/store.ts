export type PopupStatus = 'closed' | 'open' | 'blocked';

export interface PopupState {
  status: PopupStatus;
  window: Window | null;
}

let state: PopupState = { status: 'closed', window: null };
const listeners = new Set<() => void>();
let closedPoll: number | null = null;

const emit = (nextState: PopupState) => {
  state = nextState;
  listeners.forEach((listener) => listener());
};

const stopClosedPoll = () => {
  if (closedPoll !== null) window.clearInterval(closedPoll);
  closedPoll = null;
};

const markClosed = () => {
  stopClosedPoll();
  if (state.status !== 'closed' || state.window !== null) {
    emit({ status: 'closed', window: null });
  }
};

export const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const getSnapshot = (): PopupState => state;

// The @font-face rules of the BBB icon font in a document, with their font URLs made absolute.
export const iconFontFaceRules = (source: Document): string => Array.from(source.styleSheets).flatMap((sheet) => {
  let rules: CSSRule[];
  try { rules = Array.from(sheet.cssRules); } catch { return []; }
  const base = sheet.href || source.baseURI;
  return rules
    .filter((rule) => rule.cssText.startsWith('@font-face') && rule.cssText.includes('bbb-icons'))
    .map((rule) => rule.cssText.replace(/url\("([^"]+)"\)/g, (_match, url: string) => `url("${new URL(url, base).toString()}")`));
}).join('\n');

export const openOrFocus = (title: string, width = 520): void => {
  if (state.window && !state.window.closed) {
    state.window.focus();
    return;
  }

  stopClosedPoll();
  const popup = window.open(
    '',
    'presentation-notes-popup',
    `popup,width=${Math.max(320, Math.round(width))},height=160,resizable=yes,scrollbars=yes`,
  );

  if (!popup) {
    emit({ status: 'blocked', window: null });
    return;
  }

  popup.document.title = title;
  const charset = popup.document.createElement('meta');
  charset.setAttribute('charset', 'utf-8');
  const stylesheet = (path: string) => {
    const link = popup.document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL(path, window.location.origin).toString();
    return link;
  };
  // Same text fonts and icon classes as the meeting, so the pop-out uses the panel's icons. The meeting
  // declares the icon font face in an inline style, so that rule is copied over with absolute URLs.
  const iconFontFaces = popup.document.createElement('style');
  iconFontFaces.textContent = iconFontFaceRules(document);
  popup.document.head.replaceChildren(
    charset,
    stylesheet('/html5client/stylesheets/fonts.css'),
    stylesheet('/html5client/stylesheets/bbb-icons.css'),
    iconFontFaces,
  );
  const root = popup.document.createElement('div');
  root.id = 'presentation-notes-popup-root';
  popup.document.body.replaceChildren(root);
  popup.document.body.style.margin = '0';
  popup.document.body.style.overflow = 'hidden';
  closedPoll = window.setInterval(() => {
    if (popup.closed) markClosed();
  }, 500);
  emit({ status: 'open', window: popup });
  popup.focus();
};

export const close = (): void => {
  const popup = state.window;
  stopClosedPoll();
  if (popup && !popup.closed) popup.close();
  markClosed();
};
