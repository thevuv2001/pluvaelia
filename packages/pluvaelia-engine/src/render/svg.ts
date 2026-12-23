import type { Frame, Side } from '../core/frame.js';
import type { TextBlock } from './text.js';
import { drawText, escapeXml, layText, round } from './text.js';
import type { Theme } from './theme.js';
import { textOn } from './theme.js';

export interface Drawing {
  svg: string;
  width: number;
  height: number;
}

/** A drawing before it gets its frame. */
export type Content = Omit<Drawing, 'svg'> & { body: string };

export interface Sheet {
  /** Goes before the names in the SVG, so that several can stand in one page. */
  id: string;
  /** Whether the paper is drawn, or left to the page around the picture. */
  paper: boolean;
  type: string;
}

interface Block {
  width: number;
  height: number;
  side: Side;
  draw: (x: number, y: number) => string;
}

const EDGE = 16;
const GAP = 10;

const textBlock = (text: string, side: Side, theme: Theme, size: number, bold = false): Block => {
  const block = layText(text, { size, bold, limit: 900 });
  const [anchor, shift] = (
    { left: ['start', 0], center: ['middle', 0.5], right: ['end', 1] } as const
  )[side];
  return {
    ...block,
    side,
    draw: (x, y) => drawText(block, x + block.width * shift, y, theme.text, { anchor }),
  };
};

const legendBlock = ({ rows, side, table }: NonNullable<Frame['legend']>, theme: Theme): Block => {
  const cells = rows.map((row) =>
    row.map(({ text, bold }): TextBlock => layText(text, { size: 12, bold, limit: 320 }))
  );
  const inset = table ? 10 : 0;
  const mark = (row: number, at: number) => (!table && rows[row][at].color ? 20 : 0);
  const columns: number[] = [];
  const heights = cells.map((row, r) => {
    for (const [at, { width }] of row.entries()) {
      columns[at] = Math.max(columns[at] ?? 0, width + mark(r, at) + inset * 2);
    }
    return Math.max(...row.map(({ height }) => height)) + (table ? 8 : 4);
  });
  const padding = table ? 0 : 10;
  const width = columns.reduce((sum, value) => sum + value, padding * 2);
  const height = heights.reduce((sum, value) => sum + value, padding * 1.4);
  const box = (x: number, y: number, w: number, h: number, fill: string, corner = 0) =>
    `<rect x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${round(h)}" rx="${corner}" fill="${fill}" stroke="${theme.border}" stroke-width="1.25"/>`;
  return {
    width,
    height,
    side,
    draw: (left, top) => {
      const parts = table ? [] : [box(left, top, width, height, theme.paper, 4)];
      let y = top + padding * 0.7;
      for (const [r, row] of rows.entries()) {
        let x = left + padding;
        for (const [at, column] of columns.entries()) {
          const cell = row[at] as (typeof row)[number] | undefined;
          if (table) {
            parts.push(box(x, y, column, heights[r], cell?.color ?? theme.paper));
          } else if (cell?.color) {
            parts.push(box(x, y + heights[r] / 2 - 6, 12, 12, cell.color));
          }
          if (cell) {
            const text = cells[r][at];
            const color = table ? textOn(cell.color, theme) : theme.text;
            const textY = y + (heights[r] - text.height) / 2;
            parts.push(drawText(text, x + inset + mark(r, at), textY, color, { anchor: 'start' }));
          }
          x += column;
        }
        y += heights[r];
      }
      return parts.join('');
    },
  };
};

/** Lines and boxes waver as if drawn by hand, and words stay as they are. */
const byHand = (body: string, id: string, width: number, height: number): string => {
  const words: string[] = [];
  const shapes = body.replace(
    /<g transform="rotate[^>]*><text.*?<\/text><\/g>|<text.*?<\/text>/gs,
    (text) => {
      words.push(text);
      return '';
    }
  );
  return (
    `<defs><filter id="${id}-hand" filterUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}">` +
    '<feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="4" result="noise"/>' +
    '<feDisplacementMap in="SourceGraphic" in2="noise" scale="6" xChannelSelector="R" yChannelSelector="G"/>' +
    `</filter></defs><g filter="url(#${id}-hand)">${shapes}</g><g pointer-events="none">${words.join('')}</g>`
  );
};

/** Puts the frame around a drawing. Types draw the title themselves and leave it out of `frame`. */
export const finish = (content: Content, frame: Frame, theme: Theme, sheet: Sheet): Drawing => {
  const above: Block[] = [];
  const below: Block[] = [];
  if (frame.header) {
    above.push(textBlock(frame.header.text, frame.header.side, theme, 12));
  }
  if (frame.legend && frame.legend.rows.length > 0) {
    (frame.legend.top ? above : below).push(legendBlock(frame.legend, theme));
  }
  if (frame.caption) {
    below.push(textBlock(frame.caption.text, frame.caption.side, theme, 14));
  }
  if (frame.footer) {
    below.push(textBlock(frame.footer.text, frame.footer.side, theme, 12));
  }
  const tab = frame.mainframe ? layText(frame.mainframe, { size: 12, bold: true }) : undefined;
  const border = tab ? 8 : 0;
  const width = Math.ceil(
    Math.max(
      content.width,
      ...[...above, ...below].map((block) => block.width + EDGE * 2),
      tab ? tab.width + 60 : 0
    ) +
      border * 2
  );
  const parts: string[] = [];
  let y = border + (tab ? tab.height + 14 : 0) + (above.length > 0 ? GAP : 0);
  const place = (block: Block) => {
    const shift = { left: 0, center: 0.5, right: 1 }[block.side];
    const x = border + EDGE + (width - (border + EDGE) * 2 - block.width) * shift;
    parts.push(block.draw(x, y));
    y += block.height + GAP;
  };
  above.forEach(place);
  if (above.length > 0) {
    y -= GAP;
  }
  const left = round((width - content.width) / 2);
  parts.push(
    left || y ? `<g transform="translate(${left} ${round(y)})">${content.body}</g>` : content.body
  );
  y += content.height;
  below.forEach(place);
  const height = Math.ceil(y + border + (below.length > 0 ? 4 : 0));
  if (tab) {
    const line = `fill="none" stroke="${theme.border}" stroke-width="1.25"`;
    const foot = border + tab.height + 10;
    parts.push(
      `<path ${line} d="M${border} ${border}H${width - border}V${height - border}H${border}zM${border} ${round(foot)}h${round(tab.width + 20)}l10 -10V${border}"/>`,
      drawText(tab, border + 12, border + 5, theme.text, { anchor: 'start' })
    );
  }
  const drawn = theme.sketch ? byHand(parts.join(''), sheet.id, width, height) : parts.join('');
  const name = frame.accTitle ?? frame.title;
  const about = [
    name ? `<title>${escapeXml(name.replace(/<[^>]*>/g, ''))}</title>` : '',
    frame.accDescription ? `<desc>${escapeXml(frame.accDescription)}</desc>` : '',
  ].join('');
  const paper = sheet.paper
    ? `<rect width="${width}" height="${height}" fill="${theme.paper}"/>`
    : '';
  return {
    svg:
      `<svg xmlns="http://www.w3.org/2000/svg" id="${escapeXml(sheet.id)}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-roledescription="${sheet.type}" font-family="${escapeXml(theme.font)}">` +
      `${about}${paper}${drawn}</svg>`,
    width,
    height,
  };
};

export const path = (points: [number, number][]): string =>
  points.map(([x, y], i) => `${i ? 'L' : 'M'}${round(x)} ${round(y)}`).join('');
