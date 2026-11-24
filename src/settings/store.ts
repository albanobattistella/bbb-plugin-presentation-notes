export const STORAGE_KEY = 'bbb-plugin-presentation-notes.settings.v1';
export const MIN_FONT_SIZE = 10;
export const MAX_FONT_SIZE = 48;
export type FontFamily = 'default' | 'sans-serif' | 'serif' | 'monospace';
export interface ReadingSettings { family: FontFamily; size: number; color: 'auto' | string }
export interface StoredSettings extends ReadingSettings { version: 1 }
export const DEFAULT_SETTINGS: ReadingSettings = { family: 'default', size: 14, color: 'auto' };

const families: FontFamily[] = ['default', 'sans-serif', 'serif', 'monospace'];
const isColor = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
export const validateSettings = (value: unknown): ReadingSettings => {
  if (!value || typeof value !== 'object') return { ...DEFAULT_SETTINGS };
  const source = value as Record<string, unknown>;
  if ('version' in source && source.version !== 1) return { ...DEFAULT_SETTINGS };
  const numericSize = typeof source.size === 'number' && Number.isInteger(source.size)
    ? Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, source.size)) : DEFAULT_SETTINGS.size;
  return {
    family: typeof source.family === 'string' && families.includes(source.family as FontFamily) ? source.family as FontFamily : DEFAULT_SETTINGS.family,
    size: numericSize,
    color: source.color === 'auto' || isColor(source.color) ? source.color : DEFAULT_SETTINGS.color,
  };
};

export interface StorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void }
export const readSettings = (storage: StorageLike): ReadingSettings => {
  try { const value = storage.getItem(STORAGE_KEY); return value ? validateSettings(JSON.parse(value)) : { ...DEFAULT_SETTINGS }; } catch { return { ...DEFAULT_SETTINGS }; }
};
export const writeSettings = (storage: StorageLike, settings: ReadingSettings): void => {
  try { storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, ...settings })); } catch { /* Keep in-memory settings when storage is blocked. */ }
};

export const storageFromWindow = (target: { localStorage: StorageLike } | undefined): StorageLike | null => {
  if (!target) return null;
  try { return target.localStorage; } catch { return null; }
};
const browserStorage = (): StorageLike | null => storageFromWindow(typeof window === 'undefined' ? undefined : window);
const initialStorage = browserStorage();
let current = initialStorage ? readSettings(initialStorage) : { ...DEFAULT_SETTINGS };
const listeners = new Set<() => void>();
export const subscribe = (listener: () => void): (() => void) => { listeners.add(listener); return () => listeners.delete(listener); };
export const getSnapshot = (): ReadingSettings => current;
export const setSettings = (settings: ReadingSettings): void => {
  current = validateSettings(settings);
  const storage = browserStorage();
  if (storage) writeSettings(storage, current);
  listeners.forEach((listener) => listener());
};
export const resetSettings = (): void => setSettings({ ...DEFAULT_SETTINGS });

export const FONT_STACKS: Record<FontFamily, string> = {
  default: '"Source Sans Pro", Arial, sans-serif',
  'sans-serif': 'Arial, Helvetica, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  monospace: '"Courier New", Courier, monospace',
};
