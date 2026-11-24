// Font size of the speaker notes, shared by the side panel and the pop-out and saved in the browser.
// The key keeps its v1 name so the size saved by earlier versions is kept; their family and color are ignored.
export const STORAGE_KEY = 'bbb-plugin-presentation-notes.settings.v1';
export const MIN_FONT_SIZE = 10;
export const MAX_FONT_SIZE = 32;
export const DEFAULT_FONT_SIZE = 14;
export const FONT_SIZE_STEP = 2;

export const validateFontSize = (value: unknown): number => (
  typeof value === 'number' && Number.isInteger(value)
    ? Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, value))
    : DEFAULT_FONT_SIZE
);

export interface StorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void }

export const readFontSize = (storage: StorageLike): number => {
  try {
    const value = storage.getItem(STORAGE_KEY);
    if (!value) return DEFAULT_FONT_SIZE;
    const parsed = JSON.parse(value) as Record<string, unknown> | null;
    if (!parsed || typeof parsed !== 'object' || ('version' in parsed && parsed.version !== 1)) return DEFAULT_FONT_SIZE;
    return validateFontSize(parsed.size);
  } catch {
    return DEFAULT_FONT_SIZE;
  }
};

export const writeFontSize = (storage: StorageLike, size: number): void => {
  try { storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, size })); } catch { /* Keep the in-memory size when storage is blocked. */ }
};

export const storageFromWindow = (target: { localStorage: StorageLike } | undefined): StorageLike | null => {
  if (!target) return null;
  try { return target.localStorage; } catch { return null; }
};

const browserStorage = (): StorageLike | null => storageFromWindow(typeof window === 'undefined' ? undefined : window);
const initialStorage = browserStorage();
let current = initialStorage ? readFontSize(initialStorage) : DEFAULT_FONT_SIZE;
const listeners = new Set<() => void>();

export const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const getSnapshot = (): number => current;
export const setFontSize = (size: number): void => {
  current = validateFontSize(size);
  const storage = browserStorage();
  if (storage) writeFontSize(storage, current);
  listeners.forEach((listener) => listener());
};
export const canIncrease = (size: number): boolean => size < MAX_FONT_SIZE;
export const canDecrease = (size: number): boolean => size > MIN_FONT_SIZE;
export const increaseFontSize = (): void => setFontSize(current + FONT_SIZE_STEP);
export const decreaseFontSize = (): void => setFontSize(current - FONT_SIZE_STEP);
