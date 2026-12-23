import type { Frame } from '../core/frame.js';
import type { Content } from './svg.js';
import { path } from './svg.js';
import type { TextBlock } from './text.js';
import { drawText, layText, round } from './text.js';
import type { Theme } from './theme.js';
import { textOn } from './theme.js';

export type Point = [number, number];

export interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Pen {
  fill?: string;
  stroke?: string;
  width?: number;
  dash?: string;
  /** Radius of the corners. */
  round?: number;
  opacity?: number;
}

const paint = ({ fill = 'none', stroke, width = 1.25, dash, opacity }: Pen) =>
  `fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"` : ''}${dash ? ` stroke-dasharray="${dash}"` : ''}${opacity === undefined ? '' : ` fill-opacity="${opacity}"`}`;

export const rect = ({ x, y, width, height }: Area, pen: Pen): string =>
  `<rect x="${round(x)}" y="${round(y)}" width="${round(Math.max(0, width))}" height="${round(Math.max(0, height))}"${pen.round ? ` rx="${round(pen.round)}"` : ''} ${paint(pen)}/>`;

export const circle = (x: number, y: number, r: number, pen: Pen): string =>
  `<circle cx="${round(x)}" cy="${round(y)}" r="${round(r)}" ${paint(pen)}/>`;

export const shape = (points: Point[], pen: Pen): string =>
  `<path d="${path(points)}z" ${paint(pen)}/>`;

export const line = (points: Point[], pen: Pen): string =>
  `<path d="${path(points)}" ${paint({ ...pen, fill: 'none' })}/>`;

/** A path with numbers of its own. */
export const curve = (d: string, pen: Pen): string =>
  `<path d="${d.replace(/-?\d+\.\d+/g, (value) => String(round(Number(value))))}" ${paint(pen)}/>`;

/** The head of an arrow that ends at `to`. */
export const arrowHead = (from: Point, to: Point, color: string, isSolid = false): string => {
  const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const wing = (turn: number): Point => [
    to[0] - 9.5 * Math.cos(angle + turn),
    to[1] - 9.5 * Math.sin(angle + turn),
  ];
  const points: Point[] = [wing(0.45), to, wing(-0.45)];
  return isSolid ? shape(points, { fill: color }) : line(points, { stroke: color });
};

/** Puts what belongs to one line of code together, so that a click can find that line. */
export const mark = (number: number, body: string): string =>
  body && `<g data-line="${number}">${body}</g>`;

export const heightOf = (blocks: TextBlock[], gap = 0): number =>
  blocks.reduce((sum, { height }) => sum + height + gap, -gap);
export const widthOf = (blocks: TextBlock[]): number =>
  Math.max(0, ...blocks.map(({ width }) => width));

/** Several texts below each other. `x` is their middle, or their start or end. */
export const stack = (
  blocks: TextBlock[],
  x: number,
  top: number,
  color: string,
  options: { anchor?: 'start' | 'middle' | 'end'; halo?: string; gap?: number } = {}
): string => {
  let y = top;
  return blocks
    .map((block) => {
      const drawn = drawText(block, x, y, color, options);
      y += block.height + (options.gap ?? 0);
      return drawn;
    })
    .join('');
};

/** A box with words in its middle. The first text is its name. */
export const labelBox = (
  area: Area,
  blocks: TextBlock[],
  theme: Theme,
  { color, ...pen }: Pen & { color?: string } = {}
): string =>
  rect(area, { fill: color ?? theme.node, stroke: theme.border, ...pen }) +
  stack(
    blocks,
    area.x + area.width / 2,
    area.y + (area.height - heightOf(blocks)) / 2,
    textOn(color, theme)
  );

/** A name in bold, with small lines of details below it. */
export const nameBlocks = (name: string, details: string[], limit = 180): TextBlock[] => [
  ...(name ? [layText(name, { bold: true, limit })] : []),
  ...details.map((text) => layText(text, { size: 12, limit })),
];

const MARGIN = 24;

/** Puts a drawing on a sheet that is as large as it needs, below its title. */
export const page = (body: string, area: Area, frame: Frame, theme: Theme): Content => {
  const title = frame.title
    ? layText(frame.title, { bold: true, size: 16, limit: Math.max(420, area.width) })
    : undefined;
  const top = MARGIN + (title ? title.height + 16 : 0);
  const width = Math.max(area.width, title?.width ?? 0) + MARGIN * 2;
  const left = (width - area.width) / 2 - area.x;
  return {
    body:
      (title ? drawText(title, width / 2, MARGIN - 4, theme.text) : '') +
      `<g transform="translate(${round(left)} ${round(top - area.y)})">${body}</g>`,
    width: Math.ceil(width),
    height: Math.ceil(top + area.height + MARGIN),
  };
};
