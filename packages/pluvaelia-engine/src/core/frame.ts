import { readColor } from './colors.js';
import type { SourceLine } from './source.js';

export type Side = 'left' | 'center' | 'right';

export interface FrameText {
  text: string;
  side: Side;
}

export interface LegendCell {
  text: string;
  color?: string;
  bold?: boolean;
}

export interface Legend {
  side: Side;
  top: boolean;
  /** Rows of a table when `table` is set, else one cell each with a small square of its color. */
  rows: LegendCell[][];
  table: boolean;
}

/** What stands around a drawing. All types share it. */
export interface Frame {
  title?: string;
  header?: FrameText;
  footer?: FrameText;
  caption?: FrameText;
  legend?: Legend;
  mainframe?: string;
  accTitle?: string;
  accDescription?: string;
}

const SIDES = { header: 'right', footer: 'center', caption: 'center', legend: 'center' } as const;
type Part = keyof typeof SIDES;

const LINE = /^(title|header|footer|caption|mainframe)\s+(?!:)(?:(left|center|right)\s+)?(\S.*)$/i;
const BLOCK = /^(header|footer|caption|legend)((?:\s+(?:left|center|right|top|bottom))*)$/i;
const ABOUT = /^(acctitle|accdescr)\s*:\s*(.+)$/i;

const sideOf = (words: string, part: Part): Side =>
  (/left|center|right/i.exec(words)?.[0].toLowerCase() as Side | undefined) ?? SIDES[part];

const bare = (text: string) => text.replace(/^"([^"]*)"$/, '$1');

const readCell = (source: string): LegendCell => {
  const bold = source.startsWith('=');
  const [, name, rest] = /^\s*(?:<(#\w+)>)?\s*(.*)$/.exec(bold ? source.slice(1) : source)!;
  return { text: rest.trim(), color: name ? readColor(name) : undefined, bold };
};

const readLegend = (words: string, lines: string[]): Legend => {
  const table = lines.length > 0 && lines.every((line) => line.startsWith('|'));
  return {
    side: sideOf(words, 'legend'),
    top: /\btop\b/i.test(words),
    table,
    rows: lines.map((line) => {
      if (table) {
        return line.replace(/^\|/, '').replace(/\|$/, '').split('|').map(readCell);
      }
      const match = /^(#\w+)\s+(.*)$/.exec(line);
      const color = match && readColor(match[1]);
      return [color ? { text: match[2], color } : { text: line }];
    }),
  };
};

/** Takes the lines of the frame out, and returns the others. */
export const readFrame = (lines: SourceLine[], frame: Frame, braces = false): SourceLine[] => {
  const rest: SourceLine[] = [];
  let depth = 0;
  for (let i = 0; i < lines.length; i++) {
    const { text } = lines[i];
    if (braces && (depth > 0 || text.endsWith('{'))) {
      depth += text.endsWith('{') ? 1 : text === '}' ? -1 : 0;
      rest.push(lines[i]);
      continue;
    }
    const block = BLOCK.exec(text);
    if (block) {
      const part = block[1].toLowerCase() as Part;
      const closing = new RegExp(String.raw`^end\s*${part}$`, 'i');
      const last = lines.findIndex((line, at) => at > i && closing.test(line.text));
      if (last > 0) {
        const content = lines.slice(i + 1, last).map((line) => line.text);
        if (part === 'legend') {
          frame.legend = readLegend(block[2], content);
        } else {
          frame[part] = { text: content.join('<br>'), side: sideOf(block[2], part) };
        }
        i = last;
        continue;
      }
    }
    const about = ABOUT.exec(text);
    if (about) {
      frame[/title/i.test(about[1]) ? 'accTitle' : 'accDescription'] = about[2];
      continue;
    }
    const line = LINE.exec(text);
    if (!line) {
      rest.push(lines[i]);
      continue;
    }
    const part = line[1].toLowerCase();
    if (part === 'title' || part === 'mainframe') {
      frame[part] = bare([line[2], line[3]].filter(Boolean).join(' '));
    } else {
      const name = part as Exclude<Part, 'legend'>;
      frame[name] = { text: bare(line[3]), side: sideOf(line[2] ?? '', name) };
    }
  }
  return rest;
};
