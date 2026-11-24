import * as React from 'react';
import styled from 'styled-components';
import { parseStructuredNotes } from './parse';
import { NoteRun } from './types';
import { FONT_STACKS, getSnapshot, subscribe } from '../settings/store';
import { useTheme } from '../theme/useTheme';

const Wrapper = styled.div<{ $background: string; $color: string; $family: string; $size: number }>`
  background: ${({ $background }) => $background};
  color: ${({ $color }) => $color};
  font-family: ${({ $family }) => $family};
  font-size: ${({ $size }) => $size}px;
  line-height: 1.55;
  white-space: pre-wrap;
`;
const Paragraph = styled.div<{ $level: number; $listed: boolean }>`
  min-height: 1.55em;
  ${({ $listed, $level }) => $listed && `padding-left: ${1.5 + $level * 1.25}em; text-indent: -1.5em;`}
`;

const renderRun = (run: NoteRun, key: number): React.ReactNode => {
  let content: React.ReactNode = run.text;
  if (run.bold) content = <b>{content}</b>;
  if (run.italic) content = <i>{content}</i>;
  if (run.underline) content = <u>{content}</u>;
  if (run.strikethrough) content = <s>{content}</s>;
  if (run.superscript) content = <sup>{content}</sup>;
  if (run.subscript) content = <sub>{content}</sub>;
  return <span key={key} style={{ color: run.color, backgroundColor: run.highlight }}>{content}</span>;
};

interface NotesRendererProps { plainText: string; structured: unknown; testId: string }
const NotesRenderer: React.FC<NotesRendererProps> = ({ plainText, structured, testId }) => {
  const notes = parseStructuredNotes(structured);
  const settings = React.useSyncExternalStore(subscribe, getSnapshot);
  const theme = useTheme();
  const color = settings.color === 'auto' ? (theme === 'dark' ? '#f5f5f5' : '#1f2937') : settings.color;
  const background = theme === 'dark' ? '#181a1b' : '#ffffff';
  return (
    <Wrapper $background={background} $color={color} $family={FONT_STACKS[settings.family]} $size={settings.size} data-ignore-dark-theme-inline data-test={testId}>
      {notes ? notes.paragraphs.map((paragraph, index) => (
        <Paragraph key={index} $level={paragraph.level} $listed={Boolean(paragraph.list)}>
          {paragraph.list?.marker && `${paragraph.list.marker} `}
          {paragraph.runs.map(renderRun)}
        </Paragraph>
      )) : plainText}
    </Wrapper>
  );
};
export default NotesRenderer;
