import * as React from 'react';
import styled from 'styled-components';
import { parseStructuredNotes } from './parse';
import { NoteRun } from './types';

const Wrapper = styled.div`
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
  return (
    <Wrapper data-ignore-dark-theme-inline data-test={testId}>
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
