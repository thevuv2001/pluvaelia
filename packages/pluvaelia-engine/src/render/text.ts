import { readColor } from '../core/colors.js';

/** Widths of the letters from space to tilde in Be Vietnam Pro, in hundredths of the text size. */
const REGULAR =
  '23,28,32,81,65,85,74,18,44,44,50,61,30,61,29,50,68,39,65,66,71,66,68,59,63,68,29,30,56,73,56,57,101,74,67,78,73,62,63,78,71,26,47,68,62,85,73,83,64,82,67,64,65,73,71,101,72,67,66,46,49,46,56,70,20,64,65,61,65,60,39,64,58,26,27,56,26,89,57,64,65,65,39,51,43,57,58,87,56,58,50,43,41,43,47'
    .split(',')
    .map(Number);

export const SIZE = 14;
const LINE = 19;
/** Letters of the fixed-width font look larger than others of their size. */
const CODE = 0.92;
const MONO = "'JetBrains Mono', Consolas, monospace";

export interface TextStyle {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  code?: boolean;
  color?: string;
}

/** Measures words of one style. A page can use the fonts it has, see `Options.measure`. */
export type Measure = (text: string, size: number, style: TextStyle) => number;

const widths = new Map<string, number>();

const letterWidth = (letter: string): number => {
  const known = widths.get(letter);
  if (known !== undefined) {
    return known;
  }
  const plain = letter.normalize('NFD').replace(/\p{M}/gu, '').replace('đ', 'd').replace('Đ', 'D');
  // Letters of other scripts are about as wide as they are high.
  const width = plain === '' ? 0 : (REGULAR[plain.charCodeAt(0) - 32] ?? 100);
  widths.set(letter, width);
  return width;
};

/** Works without a browser. A bold letter is about three percent wider. */
export const estimate: Measure = (text, size, { bold, code }) => {
  let sum = 0;
  for (const letter of text) {
    sum += code ? 60 : letterWidth(letter);
  }
  return (sum * size * (bold ? 1.03 : 1)) / 100;
};

let measure = estimate;

/** Set at the start of a drawing. */
export const setMeasure = (chosen: Measure | undefined): void => {
  measure = chosen ?? estimate;
};

/** Signs that no XML file may hold, not even escaped. */
const FORBIDDEN = /[^\t\n\r\u{20}-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]/gu;

export const escapeXml = (text: string): string =>
  text
    .replace(FORBIDDEN, '')
    .replace(/["&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export const round = (value: number): number => Math.round(value * 100) / 100;

interface Piece {
  text: string;
  style: TextStyle;
}

export interface TextBlock {
  lines: Piece[][];
  width: number;
  height: number;
  size: number;
}

const TAG = /<(\/?)(b|strong|i|em|u|s|del|code|font)(?:\s+color\s*=\s*["']?(#?\w+)["']?)?\s*>/gi;

const STYLES: Record<string, keyof TextStyle> = {
  b: 'bold',
  strong: 'bold',
  i: 'italic',
  em: 'italic',
  u: 'underline',
  s: 'strike',
  del: 'strike',
  code: 'code',
};

const fromMarkdown = (text: string): string =>
  text
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*(\S(?:.*?\S)?)\*\*/g, '<b>$1</b>')
    .replace(/~~(\S(?:.*?\S)?)~~/g, '<s>$1</s>')
    .replace(/(^|[^*])\*([^\s*](?:[^*]*[^\s*])?)\*(?!\*)/g, '$1<i>$2</i>');

/** Cuts a text at its marks. Other tags are words like any other. */
const piecesOf = (text: string, bold: boolean): Piece[][] => {
  let style: TextStyle = bold ? { bold } : {};
  return fromMarkdown(text)
    .split(/<br\s*\/?>|\\n/i)
    .map((line) => {
      const found: Piece[] = [];
      let end = 0;
      const add = (to: number) => {
        if (to > end) {
          found.push({ text: line.slice(end, to), style });
        }
      };
      for (const match of line.matchAll(TAG)) {
        add(match.index);
        end = match.index + match[0].length;
        const [, closes, name, color] = match;
        const key = STYLES[name.toLowerCase()] ?? 'color';
        const value = key === 'color' ? readColor(`#${(color ?? '').replace('#', '')}`) : true;
        style = { ...style, [key]: closes ? key === 'bold' && bold : value };
        if (closes && key === 'color') {
          style = { ...style, color: undefined };
        }
      }
      add(line.length);
      return found;
    });
};

/**
 * Breaks a text at `<br>` and where a line would be wider than `limit`. A plain text is shown as it
 * is written, with its stars and tags.
 */
export const layText = (
  text: string,
  {
    limit = 220,
    size = SIZE,
    bold = false,
    isPlain = false,
  }: { limit?: number; size?: number; bold?: boolean; isPlain?: boolean } = {}
): TextBlock => {
  const lines: Piece[][] = [];
  let width = 0;
  const found = isPlain
    ? text.split('\n').map((words): Piece[] => [{ text: words, style: bold ? { bold } : {} }])
    : piecesOf(text.trim(), bold);
  for (const pieces of found) {
    let line: Piece[] = [];
    let used = 0;
    const close = () => {
      const last = line.at(-1);
      if (last) {
        const trimmed = last.text.trimEnd();
        used -= measure(last.text, size, last.style) - measure(trimmed, size, last.style);
        last.text = trimmed;
      }
      width = Math.max(width, used);
      lines.push(line);
      line = [];
      used = 0;
    };
    for (const { text: words, style } of pieces) {
      for (const word of words.split(/(?<=\s)/)) {
        if (used > 0 && used + measure(word.trimEnd(), size, style) > limit) {
          close();
        }
        const last = line.at(-1);
        if (last?.style === style) {
          // Measured together, because letters stand closer to some neighbors than to others.
          used -= measure(last.text, size, style);
          last.text += word;
          used += measure(last.text, size, style);
        } else {
          const start = line.length === 0 ? word.trimStart() : word;
          line.push({ text: start, style });
          used += measure(start, size, style);
        }
      }
    }
    close();
  }
  return { lines, size, width, height: (lines.length * LINE * size) / SIZE };
};

/** The CSS font of words in one style. */
export const fontOf = ({ bold, italic, code }: TextStyle, size: number, family: string): string =>
  `${italic ? 'italic ' : ''}${bold ? 600 : 400} ${code ? round(size * CODE) : size}px ${code ? MONO : family}`;

const attributes = ({ bold, italic, underline, strike, code, color }: TextStyle, size: number) => {
  const lines = [underline && 'underline', strike && 'line-through'].filter(Boolean).join(' ');
  return [
    bold ? ' font-weight="600"' : '',
    italic ? ' font-style="italic"' : '',
    lines ? ` text-decoration="${lines}"` : '',
    code ? ` font-family="${MONO}" font-size="${round(size * CODE)}"` : '',
    color ? ` fill="${color}"` : '',
  ].join('');
};

/** `x` is the anchor and `y` the top of the block. */
export const drawText = (
  block: TextBlock,
  x: number,
  y: number,
  color: string,
  { anchor = 'middle', halo }: { anchor?: 'start' | 'middle' | 'end'; halo?: string } = {}
): string => {
  const step = (LINE * block.size) / SIZE;
  const rows = block.lines.map((line, i) => {
    const spans = line
      .map(({ text, style }) => {
        const look = attributes(style, block.size);
        return look ? `<tspan${look}>${escapeXml(text)}</tspan>` : escapeXml(text);
      })
      .join('');
    return `<tspan x="${round(x)}" y="${round(y + step * i + step * 0.5 + block.size * 0.36)}">${spans}</tspan>`;
  });
  const around = halo
    ? ` stroke="${halo}" stroke-width="4" paint-order="stroke" stroke-linejoin="round"`
    : '';
  return `<text text-anchor="${anchor}" font-size="${block.size}" fill="${color}" xml:space="preserve"${around}>${rows.join('')}</text>`;
};
