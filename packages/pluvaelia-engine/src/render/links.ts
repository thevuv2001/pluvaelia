import type { Flow, FlowBox, LineEnd } from '../core/flow.js';
import type { Shape } from './shapes.js';
import { drawText, layText, round } from './text.js';
import type { Theme } from './theme.js';

type Point = [number, number];

/** Lines that meet a node at the same side get a place of their own there. */
export const spread = (flow: Flow, lines: Point[][], center: Point[], shapes: Shape[]): void => {
  const sides = new Map<string, { line: Point[]; isStart: boolean; axis: 0 | 1 }[]>();
  for (const [i, line] of lines.entries()) {
    const { from, to } = flow.edges[i];
    if (line.length < 2 || from === to) {
      continue;
    }
    for (const isStart of [true, false]) {
      const node = isStart ? from : to;
      const [end, next] = isStart ? line : [line.at(-1)!, line.at(-2)!];
      const isUpright = end[0] === next[0];
      const way = Math.sign(isUpright ? next[1] - end[1] : next[0] - end[0]);
      const key = `${node} ${isUpright} ${way}`;
      const list = sides.get(key) ?? [];
      sides.set(key, list);
      list.push({ line, isStart, axis: isUpright ? 0 : 1 });
    }
  }
  const moves: (() => void)[] = [];
  for (const [key, list] of sides) {
    const node = Number(key.split(' ')[0]);
    // The corners of a diamond are where lines belong.
    const { outline } = shapes[node];
    if (list.length < 2 || flow.nodes[node].kind === 'relationship' || outline === 'diamond') {
      continue;
    }
    const { axis } = list[0];
    const { width, height } = shapes[node].inner ?? shapes[node];
    const length = axis === 0 ? width : height;
    const middle = center[node][axis];
    /** Where a line turns to after it left the node. */
    const goal = ({ line, isStart }: (typeof list)[number]) => {
      const at = isStart ? line : [...line].reverse();
      const next = at.find((point) => Math.abs(point[axis] - middle) > 0.1) ?? at[0];
      // Of two that turn to the same side, the one that turns first stands outside.
      const depth = Math.abs(at[1][1 - axis] - at[0][1 - axis]);
      const side = Math.sign(next[axis] - middle);
      return { side, depth };
    };
    const sorted = list
      .map((one) => ({ one, ...goal(one) }))
      .sort((a, b) => a.side - b.side || (a.side < 0 ? a.depth - b.depth : b.depth - a.depth));
    // A line that goes straight on cannot move, so the others stand around it.
    const straight = sorted.findIndex(({ side }) => side === 0);
    const pivot = straight < 0 ? (sorted.length - 1) / 2 : straight;
    const most = Math.max(pivot, sorted.length - 1 - pivot, 0.5);
    const gap = Math.min(24, (length / 2 - 9) / most);
    for (const [place, { one }] of sorted.entries()) {
      const shift = (place - pivot) * gap;
      const { line, isStart } = one;
      if (shift === 0 || line.length < 3) {
        continue;
      }
      moves.push(() => {
        const [a, b] = isStart ? [0, 1] : [line.length - 1, line.length - 2];
        for (const at of [a, b]) {
          const moved: Point = [...line[at]];
          moved[axis] += shift;
          line[at] = moved;
        }
        if (outline === 'oval') {
          // Beside its middle an oval is less far away.
          const reach = (axis === 0 ? height : width) / 2;
          const inward = reach * (1 - Math.sqrt(1 - (shift / (length / 2)) ** 2));
          line[a][1 - axis] += Math.sign(center[node][1 - axis] - line[a][1 - axis]) * inward;
        }
      });
    }
  }
  for (const move of moves) {
    move();
  }
};

/** Around the lower right corner of a node. */
export const selfLine = ([x, y]: Point, shape: Shape): Point[] => {
  const { width, height } = shape.inner ?? shape;
  const [right, bottom] = [x + width / 2, y + height / 2];
  const start = Math.max(y, bottom - 14);
  return [
    [right, start],
    [right + 32, start],
    [right + 32, bottom + 34],
    [right - 22, bottom + 34],
    [right - 22, bottom],
  ];
};

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const hits = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** Finds a place for the words of each line where they cover the least. */
export const placeWords = (
  lines: Point[][],
  sizes: ({ width: number; height: number } | undefined)[],
  nodes: Box[]
): (Box | undefined)[] => {
  const pieces = lines.flatMap((line) =>
    line.slice(1).map(([x, y], i): Box => {
      const [px, py] = line[i];
      return {
        left: Math.min(x, px) - 1,
        right: Math.max(x, px) + 1,
        top: Math.min(y, py) - 1,
        bottom: Math.max(y, py) + 1,
      };
    })
  );
  const taken: Box[] = [];
  return lines.map((line, index) => {
    const size = sizes[index];
    if (!size || line.length < 2) {
      return undefined;
    }
    const { width, height } = size;
    const total = line
      .slice(1)
      .map(([x, y], i) => Math.abs(x - line[i][0]) + Math.abs(y - line[i][1]));
    const longest = Math.max(...total);
    let best: Box | undefined;
    let least = Number.POSITIVE_INFINITY;
    for (const [i, length] of total.entries()) {
      const [[x1, y1], [x2, y2]] = [line[i], line[i + 1]];
      const isUpright = x1 === x2;
      const isShort = length < (isUpright ? height : width) + 8;
      for (const t of [0.5, 0.35, 0.65, 0.2, 0.8]) {
        for (const side of [1, -1]) {
          const [x, y] = [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
          const left = isUpright ? (side > 0 ? x + 6 : x - 6 - width) : x - width / 2;
          const top = isUpright ? y - height / 2 : side > 0 ? y - height - 3 : y + 3;
          const box = { left, top, right: left + width, bottom: top + height };
          const cost =
            pieces.filter((piece) => hits(piece, box)).length * 10 +
            nodes.filter((node) => hits(node, box)).length * 40 +
            taken.filter((other) => hits(other, box)).length * 40 +
            (isShort ? 6 : 0) +
            (1 - length / longest) * 4 +
            Math.abs(t - 0.5) * 5 +
            (side > 0 ? 0 : 1);
          if (cost < least) {
            [best, least] = [box, cost];
          }
        }
      }
    }
    taken.push(best!);
    return best;
  });
};

/** Cuts off the part of a line that lies inside a box. The line starts inside. */
export const cutAtBox = (line: Point[], { x, y, width, height }: FlowBox): Point[] => {
  const isInside = ([px, py]: Point) => px > x && px < x + width && py > y && py < y + height;
  const out = line.findIndex((point) => !isInside(point));
  if (out < 1) {
    return line;
  }
  const [[ax, ay], [bx, by]] = [line[out - 1], line[out]];
  const at: Point = ax === bx ? [ax, by > ay ? y + height : y] : [bx > ax ? x + width : x, ay];
  return [at, ...line.slice(out)];
};

/** Signs of UML and other standards. `out` is how far to the side, `away` how far along. */
const drawSign = (end: LineEnd, at: (away: number, out: number) => string, theme: Theme) => {
  const line = `stroke="${theme.ink}" stroke-width="1.25" stroke-linejoin="round"`;
  const hollow = `fill="${theme.paper}" ${line}`;
  const [cx, cy] = at(6, 0).split(' ');
  switch (end) {
    case 'open':
      return `<path d="M${at(9, 4.5)}L${at(0, 0)}L${at(9, -4.5)}" fill="none" ${line}/>`;
    case 'solid':
      return `<path d="M${at(9, 4)}L${at(0, 0)}L${at(9, -4)}z" fill="${theme.ink}"/>`;
    case 'triangle':
      return `<path d="M${at(12, 7)}L${at(0, 0)}L${at(12, -7)}z" ${hollow}/>`;
    case 'diamond':
    case 'fullDiamond':
      return `<path d="M${at(0, 0)}L${at(8, 5)}L${at(16, 0)}L${at(8, -5)}z" ${end === 'diamond' ? hollow : `fill="${theme.ink}" ${line}`}/>`;
    case 'plus':
      return `<circle cx="${cx}" cy="${cy}" r="6" ${hollow}/><path d="M${at(0, 0)}L${at(12, 0)}M${at(6, -6)}L${at(6, 6)}" fill="none" ${line}/>`;
    case 'dot':
      return `<circle cx="${at(4, 0).split(' ')[0]}" cy="${at(4, 0).split(' ')[1]}" r="3.5" fill="${theme.ink}"/>`;
    case 'socket': {
      const [mx, my] = at(0, -13).split(' ').map(Number);
      const [nx, ny] = at(0, 13).split(' ').map(Number);
      const [px, py] = at(5, 0).split(' ').map(Number);
      return `<path d="M${mx} ${my}Q${px * 2 - (mx + nx) / 2} ${py * 2 - (my + ny) / 2} ${nx} ${ny}" fill="none" ${line}/>`;
    }
    case 'cross':
      return `<path d="M${at(10, 5)}L${at(0, -5)}M${at(10, -5)}L${at(0, 5)}" fill="none" ${line}/>`;
    default:
      return '';
  }
};

/** Words beside the ends of a line. */
export const drawMarks = (
  line: Point[],
  marks: [string | undefined, string | undefined] | undefined,
  theme: Theme
): string =>
  (marks ?? [])
    .map((mark, end) => {
      if (!mark) {
        return '';
      }
      const [at, next] = end === 0 ? line : [line.at(-1)!, line.at(-2)!];
      const text = layText(mark, { size: 12 });
      const [ux, uy] = [Math.sign(next[0] - at[0]), Math.sign(next[1] - at[1])];
      return uy === 0
        ? drawText(text, at[0] + ux * 6, at[1] - text.height - 3, theme.text, {
            anchor: ux > 0 ? 'start' : 'end',
            halo: theme.paper,
          })
        : drawText(text, at[0] + 9, at[1] + (uy > 0 ? 4 : -text.height - 4), theme.text, {
            anchor: 'start',
            halo: theme.paper,
          });
    })
    .join('');

/** Crow's feet: a fork for many, a bar for one and a ring for none. */
const drawEnd = (end: LineEnd, [x, y]: Point, next: Point, theme: Theme): string => {
  const [ux, uy] = [Math.sign(next[0] - x), Math.sign(next[1] - y)];
  const at = (away: number, out: number) =>
    `${round(x + ux * away - uy * out)} ${round(y + uy * away + ux * out)}`;
  if (!['one', 'maybe', 'some', 'any'].includes(end)) {
    return drawSign(end, at, theme);
  }
  const bar = (away: number) => `M${at(away, -5.5)}L${at(away, 5.5)}`;
  const isMany = end === 'some' || end === 'any';
  const isMaybe = end === 'maybe' || end === 'any';
  const first = isMany ? `M${at(0, -6)}L${at(11, 0)}L${at(0, 6)}` : bar(6);
  const second = isMany ? 15 : 11;
  const ring = isMaybe
    ? `<circle cx="${round(x + ux * (second + 1))}" cy="${round(y + uy * (second + 1))}" r="4" fill="${theme.paper}" stroke="${theme.ink}" stroke-width="1.25"/>`
    : '';
  return `<path d="${first}${isMaybe ? '' : bar(second)}" fill="none" stroke="${theme.ink}" stroke-width="1.25"/>${ring}`;
};

export const drawEnds = (
  line: Point[],
  [left, right]: [LineEnd | undefined, LineEnd | undefined],
  theme: Theme
): string =>
  (left ? drawEnd(left, line[0], line[1], theme) : '') +
  (right ? drawEnd(right, line.at(-1)!, line.at(-2)!, theme) : '');
