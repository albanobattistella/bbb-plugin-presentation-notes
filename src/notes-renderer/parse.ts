import { NoteParagraph, NoteRun, StructuredNotes } from './types';

const colorPattern = /^#[0-9a-fA-F]{6}$/;

export const parseStructuredNotes = (value: unknown): StructuredNotes | null => {
  let parsed: unknown = value;
  if (typeof value === 'string') {
    if (!value) return null;
    try { parsed = JSON.parse(value); } catch { return null; }
  }
  if (!parsed || typeof parsed !== 'object') return null;
  const root = parsed as { version?: unknown; paragraphs?: unknown };
  if (root.version !== 1 || !Array.isArray(root.paragraphs)) return null;
  const paragraphs: NoteParagraph[] = [];
  for (const candidate of root.paragraphs) {
    if (!candidate || typeof candidate !== 'object') return null;
    const paragraph = candidate as { level?: unknown; list?: unknown; runs?: unknown };
    if (!Array.isArray(paragraph.runs)) return null;
    const runs: NoteRun[] = [];
    for (const candidateRun of paragraph.runs) {
      if (!candidateRun || typeof candidateRun !== 'object') return null;
      const source = candidateRun as Record<string, unknown>;
      if (typeof source.text !== 'string') return null;
      const run: NoteRun = { text: source.text };
      (['bold', 'italic', 'underline', 'strikethrough', 'superscript', 'subscript'] as const)
        .forEach((key) => { if (source[key] === true) run[key] = true; });
      if (typeof source.color === 'string' && colorPattern.test(source.color)) run.color = source.color;
      if (typeof source.highlight === 'string' && colorPattern.test(source.highlight)) run.highlight = source.highlight;
      runs.push(run);
    }
    let list: NoteParagraph['list'] = null;
    if (paragraph.list && typeof paragraph.list === 'object') {
      const source = paragraph.list as Record<string, unknown>;
      if ((source.type === 'bullet' || source.type === 'number') && typeof source.marker === 'string') {
        list = { type: source.type, marker: source.marker };
      } else return null;
    }
    paragraphs.push({ level: Number.isInteger(paragraph.level) && Number(paragraph.level) >= 0 ? Number(paragraph.level) : 0, list, runs });
  }
  return { version: 1, paragraphs };
};
