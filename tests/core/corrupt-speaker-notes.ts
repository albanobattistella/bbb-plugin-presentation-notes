export interface PayloadTransformation {
  message: string;
  transformed: number;
}

const replaceObjectValues = (value: unknown): number => {
  if (!value || typeof value !== 'object') return 0;

  let transformed = 0;
  if (Array.isArray(value)) {
    value.forEach((item) => { transformed += replaceObjectValues(item); });
    return transformed;
  }

  const record = value as Record<string, unknown>;
  Object.entries(record).forEach(([key, child]) => {
    if (key === 'speakerNotesJson' && child !== null && typeof child === 'object') {
      record[key] = '{';
      transformed += 1;
      return;
    }
    transformed += replaceObjectValues(child);
  });
  return transformed;
};

export const corruptObjectSpeakerNotesPayload = (message: string): PayloadTransformation => {
  try {
    const payload: unknown = JSON.parse(message);
    const transformed = replaceObjectValues(payload);
    return {
      message: transformed > 0 ? JSON.stringify(payload) : message,
      transformed,
    };
  } catch {
    return { message, transformed: 0 };
  }
};
