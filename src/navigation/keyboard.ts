const FORM_FIELDS = new Set(['INPUT', 'SELECT', 'TEXTAREA']);
const NEXT_KEYS = new Set(['ArrowRight', 'PageDown']);
const PREVIOUS_KEYS = new Set(['ArrowLeft', 'PageUp']);

// Slide step for a key pressed in the pop-out: 1 next, -1 previous, 0 none.
// Keys typed in a form field (such as the reading settings) keep their usual meaning.
export const slideStepForKey = (key: string, targetTagName: string, targetIsEditable = false): number => {
  if (targetIsEditable || FORM_FIELDS.has(targetTagName.toUpperCase())) return 0;
  if (NEXT_KEYS.has(key)) return 1;
  if (PREVIOUS_KEYS.has(key)) return -1;
  return 0;
};
