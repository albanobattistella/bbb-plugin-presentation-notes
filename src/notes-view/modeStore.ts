// Which slide's notes the presenter is reading: the current slide or the next one.
// Shared by the side panel and the pop-out, and not saved, so a new session starts on the current slide.
export type NotesMode = 'current' | 'next';

let current: NotesMode = 'current';
const listeners = new Set<() => void>();

export const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const getSnapshot = (): NotesMode => current;
export const setMode = (mode: NotesMode): void => {
  if (mode === current) return;
  current = mode;
  listeners.forEach((listener) => listener());
};
