/* cspell:disable */
import { blend, isDark } from '../core/colors.js';
import type { Frame } from '../core/frame.js';
import type {
  Amounts,
  Circle,
  Cynefin,
  Domain,
  Piece,
  Quadrant,
  Sankey,
  Venn,
  Wardley,
} from '../diagrams/figures.js';
import type { Area, Point } from './draw.js';
import {
  arrowHead,
  circle,
  curve,
  heightOf,
  line,
  mark,
  page,
  rect,
  shape,
  stack,
  widthOf,
} from './draw.js';
import { seriesColor } from './series.js';
import type { Content } from './svg.js';
import type { TextBlock } from './text.js';
import { drawText, layText } from './text.js';
import type { Theme } from './theme.js';
import { textOn } from './theme.js';

const EMPTY: Area = { x: 0, y: 0, width: 40, height: 20 };
const numbers = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const amount = (value: number, unit?: string) =>
  `${numbers.format(value)}${unit ? (unit === '%' ? '%' : ` ${unit}`) : ''}`;
const small = (text: string, limit = 160) => layText(text, { size: 12.5, limit });
const bold = (text: string, limit = 180) => layText(text, { bold: true, limit });

/** Words that read from below to above. */
const upright = (block: TextBlock, x: number, y: number, color: string) =>
  `<g transform="translate(${x} ${y}) rotate(-90)">${drawText(block, 0, -block.height / 2, color)}</g>`;

const overlap = (a: Area, b: Area) =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

/** Puts words beside a point, at the side where they hide the least. */
const beside = (
  { width, height }: TextBlock,
  [x, y]: Point,
  gap: number,
  taken: Area[],
  sheet: Area
): Area => {
  const places: Point[] = [
    [x + gap, y - height / 2],
    [x - width / 2, y + gap - 1],
    [x - width / 2, y - gap - height + 1],
    [x - gap - width, y - height / 2],
    [x + gap * 0.7, y - gap * 0.6 - height],
    [x + gap * 0.7, y + gap * 0.6],
    [x - gap * 0.7 - width, y - gap * 0.6 - height],
    [x - gap * 0.7 - width, y + gap * 0.6],
  ];
  let best: Area | undefined;
  let least = Infinity;
  for (const [i, [left, top]] of places.entries()) {
    const area = { x: left, y: top, width, height };
    const outside = width * height - overlap(area, sheet);
    const cost = taken.reduce((sum, one) => sum + overlap(area, one), outside * 3) + i * 0.5;
    if (cost < least) {
      least = cost;
      best = area;
    }
  }
  taken.push(best!);
  return best!;
};

export const drawQuadrant = (
  { x, y, corners, points }: Quadrant,
  frame: Frame,
  theme: Theme
): Content => {
  const SIDE = 500;
  const half = SIDE / 2;
  const parts: string[] = [];
  const sheet = { x: 0, y: 0, width: SIDE, height: SIDE };
  const taken: Area[] = [];
  for (const [name, left, top] of [
    ['top-right', half, 0],
    ['top-left', 0, 0],
    ['bottom-left', 0, half],
    ['bottom-right', half, half],
  ] as const) {
    const corner = corners[name];
    const area = { x: left, y: top, width: half, height: half };
    const fill = corner?.color ?? theme.node;
    const words = corner && bold(corner.text, half - 30);
    parts.push(
      mark(
        corner?.line ?? 0,
        rect(area, { fill, stroke: theme.border }) +
          (words ? drawText(words, left + half / 2, top + 12, textOn(corner?.color, theme)) : '')
      )
    );
    if (words) {
      taken.push({
        x: left + half / 2 - words.width / 2,
        y: top + 12,
        width: words.width,
        height: words.height,
      });
    }
  }
  const at = points.map((point): Point => [point.x * SIDE, (1 - point.y) * SIDE]);
  // Names keep off the lines in the middle too.
  for (let i = 0; i < SIDE; i += 10) {
    taken.push(
      { x: half - 2, y: i, width: 4, height: 10 },
      { x: i, y: half - 2, width: 10, height: 4 }
    );
  }
  taken.push(...at.map(([px, py]) => ({ x: px - 7, y: py - 7, width: 14, height: 14 })));
  for (const [i, point] of points.entries()) {
    const words = small(point.text, 130);
    const corner =
      corners[`${point.y >= 0.5 ? 'top' : 'bottom'}-${point.x >= 0.5 ? 'right' : 'left'}`];
    const area = beside(words, at[i], 11, taken, sheet);
    parts.push(
      mark(
        point.line,
        circle(...at[i], 6, { fill: point.color ?? seriesColor(theme, 0), stroke: theme.paper }) +
          drawText(words, area.x + words.width / 2, area.y, textOn(corner?.color, theme))
      )
    );
  }
  let left = 0;
  let bottom = SIDE;
  if (x.length > 0) {
    const ends = x.map((text) => small(text, half - 24));
    const height = Math.max(...ends.map((end) => end.height));
    parts.push(
      drawText(ends[0], 0, SIDE + 10, theme.text, { anchor: 'start' }),
      drawText(ends[1], SIDE, SIDE + 10, theme.text, { anchor: 'end' })
    );
    const [from, to] = [ends[0].width + 14, SIDE - ends[1].width - 14];
    if (to - from > 20) {
      const level = SIDE + 10 + height / 2;
      parts.push(
        line(
          [
            [from, level],
            [to, level],
          ],
          { stroke: theme.ink, width: 1 }
        ),
        arrowHead([from, level], [to, level], theme.ink)
      );
    }
    bottom += 10 + height;
  }
  if (y.length > 0) {
    const ends = y.map((text) => small(text, half - 24));
    const height = Math.max(...ends.map((end) => end.height));
    const middle = -12 - height / 2;
    parts.push(
      upright(ends[0], middle, SIDE - ends[0].width / 2, theme.text),
      upright(ends[1], middle, ends[1].width / 2, theme.text)
    );
    const [from, to] = [SIDE - ends[0].width - 14, ends[1].width + 14];
    if (from - to > 20) {
      parts.push(
        line(
          [
            [middle, from],
            [middle, to],
          ],
          { stroke: theme.ink, width: 1 }
        ),
        arrowHead([middle, from], [middle, to], theme.ink)
      );
    }
    left = -12 - height;
  }
  return page(parts.join(''), { x: left, y: 0, width: SIDE - left, height: bottom }, frame, theme);
};

export const drawSankey = ({ nodes, flows, unit }: Sankey, frame: Frame, theme: Theme): Content => {
  if (flows.length === 0) {
    return page('', EMPTY, frame, theme);
  }
  const WIDE = 14;
  const GAP = 20;
  const used = [...nodes.values()].filter(({ name }) =>
    flows.some(({ from, to }) => from === name || to === name)
  );
  const list = used.map((node, index) => ({
    ...node,
    index,
    level: 0,
    value: 0,
    y: 0,
    height: 0,
    words: [bold(node.name, 150)],
  }));
  type Node = (typeof list)[number];
  const byName = new Map(list.map((node) => [node.name, node]));
  // A node stands one step behind the last one that flows into it.
  for (const _ of list) {
    for (const { from, to } of flows) {
      const [a, b] = [byName.get(from)!, byName.get(to)!];
      b.level = Math.max(b.level, a.level + 1);
    }
  }
  const depth = Math.max(...list.map(({ level }) => level));
  const sum = (key: 'from' | 'to', name: string) =>
    flows.reduce((total, flow) => total + (flow[key] === name ? flow.value : 0), 0);
  for (const node of list) {
    node.value = Math.max(sum('from', node.name), sum('to', node.name));
    node.words.push(small(amount(node.value, unit)));
    // A source stands right before what it feeds.
    if (sum('to', node.name) === 0) {
      const next = flows.filter(({ from }) => from === node.name).map(({ to }) => byName.get(to)!);
      node.level = Math.min(...next.map(({ level }) => level)) - 1;
    }
  }
  const columns = Array.from({ length: depth + 1 }, (_, level) =>
    list.filter((node) => node.level === level)
  );
  const HEIGHT = Math.max(300, ...columns.map((column) => column.length * 62));
  const scale = Math.min(
    ...columns
      .filter((column) => column.length > 0)
      .map(
        (column) =>
          (HEIGHT - GAP * (column.length - 1)) /
          column.reduce((total, { value }) => total + value, 0)
      )
  );
  const spread = (column: Node[]) => {
    for (const node of column) {
      node.height = Math.max(2, node.value * scale);
    }
    const height = column.reduce((total, node) => total + node.height + GAP, -GAP);
    let y = (HEIGHT - height) / 2;
    for (const node of column) {
      node.y = y;
      y += node.height + GAP;
    }
  };
  columns.forEach(spread);
  const middle = ({ y, height }: Node) => y + height / 2;
  for (let round = 0; round < 8; round++) {
    const isForward = round % 2 === 0;
    for (const column of isForward ? columns : [...columns].reverse()) {
      const goal = new Map(
        column.map((node) => {
          const near = flows.filter((flow) => flow[isForward ? 'to' : 'from'] === node.name);
          const total = near.reduce((all, { value }) => all + value, 0);
          const other = (flow: (typeof flows)[number]) =>
            middle(byName.get(flow[isForward ? 'from' : 'to'])!);
          return [
            node,
            total > 0
              ? near.reduce((all, flow) => all + other(flow) * flow.value, 0) / total
              : middle(node),
          ];
        })
      );
      column.sort((a, b) => goal.get(a)! - goal.get(b)! || a.index - b.index);
      spread(column);
    }
  }
  const labels = columns.map((column) => widthOf(column.flatMap(({ words }) => words)));
  const lefts: number[] = [];
  let x = 0;
  for (const [level] of columns.entries()) {
    lefts[level] = x;
    x += WIDE + Math.max(130, labels[level] + 70);
  }
  const right = lefts[depth] + WIDE + 8 + labels[depth];
  const fillOf = (node: Node) => node.color ?? seriesColor(theme, node.index);
  const starts = new Map<Node, number>();
  const ends = new Map<Node, number>();
  const ribbons = new Map<(typeof flows)[number], [number, number]>();
  for (const node of list) {
    let y = node.y;
    for (const flow of flows
      .filter(({ from }) => from === node.name)
      .sort((a, b) => middle(byName.get(a.to)!) - middle(byName.get(b.to)!))) {
      ribbons.set(flow, [y, 0]);
      y += flow.value * scale;
    }
    starts.set(node, y);
  }
  for (const node of list) {
    let y = node.y;
    for (const flow of flows
      .filter(({ to }) => to === node.name)
      .sort((a, b) => middle(byName.get(a.from)!) - middle(byName.get(b.from)!))) {
      ribbons.get(flow)![1] = y;
      y += flow.value * scale;
    }
    ends.set(node, y);
  }
  const parts = flows.map((flow) => {
    const [a, b] = [byName.get(flow.from)!, byName.get(flow.to)!];
    const [from, to] = ribbons.get(flow)!;
    const [x1, x2] = [lefts[a.level] + WIDE, lefts[b.level]];
    const half = (x1 + x2) / 2;
    const thick = flow.value * scale;
    return mark(
      flow.line,
      curve(
        `M${x1} ${from}C${half} ${from} ${half} ${to} ${x2} ${to}V${to + thick}C${half} ${to + thick} ${half} ${from + thick} ${x1} ${from + thick}z`,
        { fill: flow.color ?? fillOf(a), opacity: 0.32 }
      )
    );
  });
  for (const node of list) {
    const left = lefts[node.level];
    parts.push(
      mark(
        node.line,
        rect({ x: left, y: node.y, width: WIDE, height: node.height }, { fill: fillOf(node) }) +
          stack(node.words, left + WIDE + 8, middle(node) - heightOf(node.words) / 2, theme.text, {
            anchor: 'start',
            halo: theme.paper,
          })
      )
    );
  }
  const top = Math.min(0, ...list.map((node) => middle(node) - heightOf(node.words) / 2));
  const bottom = Math.max(HEIGHT, ...list.map((node) => middle(node) + heightOf(node.words) / 2));
  return page(parts.join(''), { x: 0, y: top, width: right, height: bottom - top }, frame, theme);
};

export const drawFunnel = ({ items, unit }: Amounts, frame: Frame, theme: Theme): Content => {
  if (items.length === 0) {
    return page('', EMPTY, frame, theme);
  }
  const WIDTH = 420;
  const HEIGHT = 50;
  const GAP = 6;
  const most = Math.max(...items.map(({ value }) => value), 1e-9);
  const names = items.map(({ text }) => bold(text, 190));
  const left = widthOf(names) + 20;
  const center = left + WIDTH / 2;
  const percent = (part: number, whole: number) =>
    `${numbers.format(Math.round((part / (whole || 1)) * 1000) / 10)}%`;
  const notes = items.map(({ value }, i) =>
    i === 0
      ? undefined
      : small(
          i === 1
            ? percent(value, items[0].value)
            : `${percent(value, items[i - 1].value)} (${percent(value, items[0].value)} of the start)`,
          260
        )
  );
  const parts = items.map(({ value, color, line: number }, i) => {
    const y = i * (HEIGHT + GAP);
    const half = Math.max(1, (value / most) * (WIDTH / 2));
    const next = items[i + 1];
    const below = next
      ? half + (Math.max(1, (next.value / most) * (WIDTH / 2)) - half) * (HEIGHT / (HEIGHT + GAP))
      : half * 0.86;
    const fill =
      color ?? (theme.series ? seriesColor(theme, 0) : blend(theme.ink, theme.paper, 0.25));
    const shade =
      color || i === 0 || !theme.series
        ? fill
        : blend(fill, theme.paper, Math.max(0.4, 1 - i * 0.14));
    const words = bold(amount(value, unit));
    const isInside = words.width < Math.min(half, below) * 2 - 14;
    const middle = y + HEIGHT / 2;
    const note = notes[i];
    return mark(
      number,
      shape(
        [
          [center - half, y],
          [center + half, y],
          [center + below, y + HEIGHT],
          [center - below, y + HEIGHT],
        ],
        { fill: shade }
      ) +
        drawText(names[i], left - 20, middle - names[i].height / 2, theme.text, { anchor: 'end' }) +
        (isInside
          ? drawText(
              words,
              center,
              middle - words.height / 2,
              isDark(shade) ? '#ffffff' : '#111111'
            )
          : drawText(
              words,
              center + Math.max(half, below) + 8,
              middle - words.height / 2,
              theme.text,
              { anchor: 'start' }
            )) +
        (note
          ? drawText(note, left + WIDTH + 18, middle - note.height / 2, theme.text, {
              anchor: 'start',
            })
          : '')
    );
  });
  const width = left + WIDTH + Math.max(0, ...notes.map((note) => (note ? note.width + 18 : 0)));
  return page(
    parts.join(''),
    { x: 0, y: 0, width, height: items.length * (HEIGHT + GAP) - GAP },
    frame,
    theme
  );
};

export const drawWaterfall = ({ items, unit }: Amounts, frame: Frame, theme: Theme): Content => {
  if (items.length === 0) {
    return page('', EMPTY, frame, theme);
  }
  const names = items.map(({ text }) => small(text, 104));
  const values = items.map(({ value, isTotal }) =>
    layText(`${!isTotal && value > 0 ? '+' : ''}${amount(value, unit)}`, {
      size: 12.5,
      bold: isTotal,
    })
  );
  const step = Math.max(84, widthOf([...names, ...values]) + 14);
  const wide = Math.min(step - 18, 76);
  let level = 0;
  const bars = items.map(({ value, isTotal }) => {
    const from = isTotal ? 0 : level;
    level = isTotal ? value : level + value;
    return { from, to: level };
  });
  const high = Math.max(0, ...bars.flatMap(({ from, to }) => [from, to]));
  const low = Math.min(0, ...bars.flatMap(({ from, to }) => [from, to]));
  const HEIGHT = 300;
  const y = (value: number) => 22 + ((high - value) / (high - low || 1)) * HEIGHT;
  const end = items.length * step;
  const up = theme.series ? seriesColor(theme, 2) : blend(theme.ink, theme.paper, 0.35);
  const down = theme.series ? seriesColor(theme, 1) : blend(theme.ink, theme.paper, 0.12);
  const total = theme.series ? seriesColor(theme, 0) : blend(theme.ink, theme.paper, 0.75);
  const parts: string[] = [];
  const bottom = y(low);
  for (const [i, { value, isTotal, color, line: number }] of items.entries()) {
    const { from, to } = bars[i];
    const center = (i + 0.5) * step;
    const top = Math.min(y(from), y(to));
    const height = Math.max(1.5, Math.abs(y(from) - y(to)));
    const isBelow = isTotal ? value < 0 : value < 0 && top + height + 20 < bottom;
    parts.push(
      mark(
        number,
        rect(
          { x: center - wide / 2, y: top, width: wide, height },
          {
            fill: color ?? (isTotal ? total : value < 0 ? down : up),
            stroke: theme.series ? undefined : theme.border,
          }
        ) +
          drawText(
            values[i],
            center,
            isBelow ? top + height + 3 : top - values[i].height - 2,
            theme.text,
            { halo: theme.paper }
          ) +
          drawText(names[i], center, bottom + 12, theme.text)
      )
    );
    if (i < items.length - 1) {
      parts.push(
        line(
          [
            [center + wide / 2, y(to)],
            [center + step - wide / 2, y(to)],
          ],
          { stroke: theme.border, width: 1, dash: '3 3' }
        )
      );
    }
  }
  parts.push(
    line(
      [
        [0, y(0)],
        [end, y(0)],
      ],
      { stroke: theme.ink, width: 1.5 }
    )
  );
  return page(
    parts.join(''),
    { x: 0, y: 0, width: end, height: bottom + 12 + Math.max(...names.map((name) => name.height)) },
    frame,
    theme
  );
};

/** Cuts an area into pieces that are close to squares. */
const squares = (pieces: Piece[], area: Area): Map<Piece, Area> => {
  const found = new Map<Piece, Area>();
  let rest = { ...area };
  const queue = pieces.filter(({ value }) => value > 0).sort((a, b) => b.value - a.value);
  let left = queue.reduce((sum, { value }) => sum + value, 0);
  while (queue.length > 0) {
    const isWide = rest.width >= rest.height;
    const side = isWide ? rest.height : rest.width;
    const room = rest.width * rest.height;
    let row: Piece[] = [];
    let worst = Infinity;
    for (let count = 1; count <= queue.length; count++) {
      const some = queue.slice(0, count);
      const sum = some.reduce((all, { value }) => all + value, 0);
      const thick = ((sum / left) * room) / side;
      const now = Math.max(
        ...some.map(({ value }) => {
          const long = (value / sum) * side;
          return Math.max(long / thick, thick / long);
        })
      );
      if (now > worst) {
        break;
      }
      worst = now;
      row = some;
    }
    const sum = row.reduce((all, { value }) => all + value, 0);
    const thick = ((sum / left) * room) / side;
    let at = isWide ? rest.y : rest.x;
    for (const piece of row) {
      const long = (piece.value / sum) * side;
      found.set(
        piece,
        isWide
          ? { x: rest.x, y: at, width: thick, height: long }
          : { x: at, y: rest.y, width: long, height: thick }
      );
      at += long;
    }
    rest = isWide
      ? { ...rest, x: rest.x + thick, width: rest.width - thick }
      : { ...rest, y: rest.y + thick, height: rest.height - thick };
    left -= sum;
    queue.splice(0, row.length);
  }
  return found;
};

export const drawTreemap = (
  roots: Piece[],
  unit: string | undefined,
  frame: Frame,
  theme: Theme
): Content => {
  const sheet = { x: 0, y: 0, width: 780, height: 460 };
  const HEAD = 26;
  const parts: string[] = [];
  const draw = (pieces: Piece[], area: Area, level: number, base?: string) => {
    for (const [piece, place] of squares(pieces, area)) {
      const own =
        piece.color ??
        base ??
        (theme.series
          ? blend(seriesColor(theme, roots.indexOf(piece)), theme.paper, 0.35)
          : undefined);
      const cut = {
        x: place.x + 1.5,
        y: place.y + 1.5,
        width: place.width - 3,
        height: place.height - 3,
      };
      const isGroup = piece.children.length > 0;
      const ink = textOn(own, theme);
      const room = cut.width - 12;
      const drawn = [
        rect(cut, { fill: own ?? theme.node, stroke: theme.border, width: isGroup ? 1.25 : 0.9 }),
      ];
      if (isGroup) {
        const name = bold(piece.text, 1000);
        const value = small(amount(piece.value, unit));
        const hasHead = cut.height > HEAD + 24 && name.width < room;
        if (hasHead) {
          drawn.push(
            drawText(name, cut.x + 8, cut.y + (HEAD - name.height) / 2, ink, { anchor: 'start' })
          );
          if (name.width + value.width + 16 < room) {
            drawn.push(
              drawText(value, cut.x + cut.width - 8, cut.y + (HEAD - value.height) / 2, ink, {
                anchor: 'end',
              })
            );
          }
        }
        parts.push(mark(piece.line, drawn.join('')));
        const top = hasHead ? HEAD : 4;
        const inner = {
          x: cut.x + 3,
          y: cut.y + top,
          width: cut.width - 6,
          height: cut.height - top - 3,
        };
        if (inner.width > 4 && inner.height > 4) {
          draw(piece.children, inner, level + 1, own && blend(own, theme.paper, 0.6));
        }
        continue;
      }
      const words = [
        layText(piece.text, { size: 13, bold: true, limit: Math.max(20, room) }),
        small(amount(piece.value, unit)),
      ];
      while (words.length > 0 && (heightOf(words) > cut.height - 6 || widthOf(words) > room)) {
        words.pop();
      }
      if (words.length > 0) {
        drawn.push(
          stack(words, cut.x + cut.width / 2, cut.y + (cut.height - heightOf(words)) / 2, ink)
        );
      }
      const title = `<title>${amount(piece.value, unit)}</title>`;
      parts.push(mark(piece.line, drawn.join('') + (words.length < 2 ? title : '')));
    }
  };
  draw(roots, sheet, 0);
  return page(parts.join(''), sheet, frame, theme);
};

interface Oval {
  x: number;
  y: number;
  a: number;
  b: number;
  turn: number;
}

/** Places of two, three or four sets that overlap in every way. */
const OVALS: Record<number, Oval[]> = {
  1: [{ x: 0, y: 0, a: 1, b: 1, turn: 0 }],
  2: [
    { x: -0.6, y: 0, a: 1, b: 1, turn: 0 },
    { x: 0.6, y: 0, a: 1, b: 1, turn: 0 },
  ],
  3: [
    { x: -0.58, y: -0.34, a: 1, b: 1, turn: 0 },
    { x: 0.58, y: -0.34, a: 1, b: 1, turn: 0 },
    { x: 0, y: 0.66, a: 1, b: 1, turn: 0 },
  ],
  4: [
    { x: -0.7, y: 0.22, a: 1.5, b: 0.86, turn: 0.79 },
    { x: -0.12, y: -0.12, a: 1.5, b: 0.86, turn: 0.79 },
    { x: 0.12, y: -0.12, a: 1.5, b: 0.86, turn: -0.79 },
    { x: 0.7, y: 0.22, a: 1.5, b: 0.86, turn: -0.79 },
  ],
};

/** How far a point lies inside an oval, below zero outside. */
const depthIn = ({ x, y, a, b, turn }: Oval, px: number, py: number): number => {
  const [dx, dy] = [px - x, py - y];
  const u = (dx * Math.cos(turn) + dy * Math.sin(turn)) / a;
  const v = (-dx * Math.sin(turn) + dy * Math.cos(turn)) / b;
  return (1 - Math.hypot(u, v)) * Math.min(a, b);
};

export const drawVenn = ({ sets, shared }: Venn, frame: Frame, theme: Theme): Content => {
  if (sets.length === 0) {
    return page('', EMPTY, frame, theme);
  }
  const ovals = OVALS[sets.length];
  const blocksOf = ({ label, items }: Circle) => [
    ...(label ? [bold(label, 120)] : []),
    ...items.map(({ text }) => small(text, 120)),
  ];
  const regions = [...sets.map((set) => ({ ...set, ids: [set.id] })), ...shared].map((one) => ({
    one,
    blocks: blocksOf(one),
    x: 0,
    y: 0,
    room: 0,
  }));
  for (const region of regions) {
    region.room = -Infinity;
    const own = sets.map(({ id }) => region.one.ids.includes(id));
    // Slightly nearer to the middle of the picture wins, so that the places are even.
    for (let px = -2.2; px <= 2.2; px += 0.02) {
      for (let py = -2.2; py <= 2.2; py += 0.02) {
        const room = Math.min(...ovals.map((oval, i) => (own[i] ? 1 : -1) * depthIn(oval, px, py)));
        if (room > region.room + 1e-9) {
          Object.assign(region, { room, x: px, y: py });
        }
      }
    }
  }
  const need = Math.max(
    ...regions.map(({ blocks, room }) => {
      const [w, h] = [widthOf(blocks) / 2, heightOf(blocks) / 2];
      return (Math.hypot(w, h) * 0.86 + 4) / Math.max(0.08, room);
    })
  );
  const scale = Math.min(330, Math.max(130, need));
  const parts = sets.map(({ color, line: number }, i) => {
    const { x, y, a, b, turn } = ovals[i];
    const fill = color ?? (theme.series ? seriesColor(theme, i) : theme.ink);
    const degrees = (turn * 180) / Math.PI;
    return mark(
      number,
      `<ellipse cx="0" cy="0" rx="${(a * scale).toFixed(2)}" ry="${(b * scale).toFixed(2)}" transform="translate(${(x * scale).toFixed(2)} ${(y * scale).toFixed(2)}) rotate(${degrees.toFixed(1)})" fill="${fill}" fill-opacity="${color ? 0.6 : theme.series ? 0.25 : 0.06}" stroke="${theme.border}" stroke-width="1.5"/>`
    );
  });
  for (const { one, blocks, x, y } of regions) {
    const top = y * scale - heightOf(blocks) / 2;
    parts.push(mark(one.line, stack(blocks, x * scale, top, theme.text)));
  }
  // The box around a turned oval.
  const reach = ({ a, b, turn }: Oval): Point => [
    Math.hypot(a * Math.cos(turn), b * Math.sin(turn)),
    Math.hypot(a * Math.sin(turn), b * Math.cos(turn)),
  ];
  const left = Math.min(...ovals.map((oval) => oval.x - reach(oval)[0])) * scale;
  const right = Math.max(...ovals.map((oval) => oval.x + reach(oval)[0])) * scale;
  const top = Math.min(...ovals.map((oval) => oval.y - reach(oval)[1])) * scale;
  const bottom = Math.max(...ovals.map((oval) => oval.y + reach(oval)[1])) * scale;
  return page(
    parts.join(''),
    { x: left, y: top, width: right - left, height: bottom - top },
    frame,
    theme
  );
};

export const drawWardley = (
  { stages, parts: needs, links, notes }: Wardley,
  frame: Frame,
  theme: Theme
): Content => {
  const [W, H] = [800, 500];
  const names = stages.length > 0 ? stages : 'Genesis,Custom built,Product,Commodity'.split(',');
  const parts: string[] = [];
  const at = (x: number, y: number): Point => [x * W, (1 - y) * H];
  // The stages of a Wardley map are not of the same width.
  const cuts =
    names.length === 4 ? [0, 0.175, 0.4, 0.7, 1] : [...names.map((_, i) => i / names.length), 1];
  for (const [i, name] of names.entries()) {
    const words = small(name, (cuts[i + 1] - cuts[i]) * W - 12);
    if (i > 0) {
      parts.push(
        line([at(cuts[i], 0), at(cuts[i], 1)], { stroke: theme.border, width: 0.8, dash: '3 5' })
      );
    }
    parts.push(drawText(words, cuts[i] * W + 6, H + 10, theme.text, { anchor: 'start' }));
  }
  parts.push(
    line(
      [
        [0, 0],
        [0, H],
        [W, H],
      ],
      { stroke: theme.ink, width: 1.5 }
    ),
    arrowHead([0, H], [W, H], theme.ink, true),
    arrowHead([0, H], [0, 0], theme.ink, true)
  );
  const sides = ['Visible', 'Invisible'].map((text) => small(text));
  parts.push(
    upright(sides[0], -16, sides[0].width / 2, theme.text),
    upright(sides[1], -16, H - sides[1].width / 2, theme.text)
  );
  const taken: Area[] = [];
  const sheet = { x: 2, y: 0, width: W, height: H };
  const list = [...needs.values()];
  for (const { kind, x, y } of list) {
    const [px, py] = at(x, y);
    taken.push(
      kind === 'anchor'
        ? { x: px - 1, y: py - 1, width: 2, height: 2 }
        : { x: px - 7, y: py - 7, width: 14, height: 14 }
    );
  }
  for (const { from, to } of links) {
    const [a, b] = [needs.get(from)!, needs.get(to)!].map(({ x, y }) => at(x, y));
    // Lines count as a row of small boxes, so that names keep off them.
    for (let i = 1; i < 20; i++) {
      const t = i / 20;
      taken.push({
        x: a[0] + (b[0] - a[0]) * t - 2,
        y: a[1] + (b[1] - a[1]) * t - 2,
        width: 4,
        height: 4,
      });
    }
  }
  const words = new Map<string, Area>();
  for (const link of links) {
    const [a, b] = [needs.get(link.from)!, needs.get(link.to)!].map(({ x, y }) => at(x, y));
    const text = small(link.text);
    parts.push(
      mark(
        link.line,
        line([a, b], { stroke: theme.ink, width: 1.1, dash: link.isDashed ? '5 4' : undefined }) +
          (link.text
            ? drawText(text, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - text.height / 2, theme.text, {
                halo: theme.paper,
              })
            : '')
      )
    );
  }
  const moving = '#dc2626';
  for (const need of list) {
    const point = at(need.x, need.y);
    const found: string[] = [];
    if (need.to !== undefined) {
      const goal = at(need.to, need.y);
      const way = Math.sign(goal[0] - point[0]) || 1;
      const end: Point = [goal[0] - way * 7, goal[1]];
      found.push(
        line([point, end], { stroke: moving, dash: '5 4' }),
        arrowHead(point, end, moving, true),
        circle(...goal, 6.5, { fill: theme.paper, stroke: moving })
      );
      taken.push({
        x: Math.min(point[0], goal[0]),
        y: point[1] - 7,
        width: Math.abs(goal[0] - point[0]) + 7,
        height: 14,
      });
      if (need.hasInertia) {
        const middle = (point[0] + goal[0]) / 2;
        found.push(
          rect({ x: middle - 3, y: point[1] - 13, width: 6, height: 26 }, { fill: theme.ink })
        );
      }
    } else if (need.hasInertia) {
      found.push(
        rect({ x: point[0] + 13, y: point[1] - 13, width: 6, height: 26 }, { fill: theme.ink })
      );
    }
    const label = [bold(need.label, 130), ...(need.remark ? [small(`(${need.remark})`, 130)] : [])];
    if (need.kind === 'anchor') {
      found.push(
        stack(label, point[0], point[1] - heightOf(label) / 2, theme.text, { halo: theme.paper })
      );
    } else {
      found.push(
        need.kind === 'pipeline'
          ? rect(
              { x: point[0] - 7, y: point[1] - 7, width: 14, height: 14 },
              { fill: need.color ?? theme.paper, stroke: theme.ink, width: 1.8 }
            )
          : circle(...point, 6.5, {
              fill: need.color ?? theme.paper,
              stroke: theme.ink,
              width: 1.8,
            })
      );
      const area = beside(
        { ...label[0], width: widthOf(label), height: heightOf(label) },
        point,
        12,
        taken,
        sheet
      );
      words.set(need.id, area);
      found.push(stack(label, area.x + area.width / 2, area.y, theme.text, { halo: theme.paper }));
    }
    parts.push(mark(need.line, found.join('')));
  }
  for (const { text, x, y, color, line: number } of notes) {
    const block = small(text, 170);
    const [px, py] = at(x, y);
    const area = {
      x: Math.min(px, W - block.width - 16),
      y: Math.min(py, H - block.height - 12),
      width: block.width + 16,
      height: block.height + 10,
    };
    parts.push(
      mark(
        number,
        rect(area, { fill: color ?? theme.soft, stroke: theme.border, width: 1 }) +
          drawText(block, area.x + 8, area.y + 5, textOn(color, theme), { anchor: 'start' })
      )
    );
  }
  const deepest = Math.max(
    ...names.map((name, i) => small(name, (cuts[i + 1] - cuts[i]) * W - 12).height)
  );
  return page(
    parts.join(''),
    { x: -28, y: -6, width: W + 34, height: H + 16 + deepest },
    frame,
    theme
  );
};

const PLACES: Record<Exclude<Domain, 'confusion'>, Point> = {
  complex: [0, 0],
  complicated: [1, 0],
  chaotic: [0, 1],
  clear: [1, 1],
};

const domainNames = (): Record<Domain, [string, string]> => ({
  complex: ['Complex', 'Probe, sense, respond'],
  complicated: ['Complicated', 'Sense, analyze, respond'],
  chaotic: ['Chaotic', 'Act, sense, respond'],
  clear: ['Clear', 'Sense, categorize, respond'],
  confusion: ['Confusion', ''],
});

export const drawCynefin = ({ domains, moves }: Cynefin, frame: Frame, theme: Theme): Content => {
  const names = domainNames();
  const wordsOf = (id: Domain) => {
    const own = domains[id];
    const [name, way] = names[id];
    return {
      name: bold(own?.label || name, 230),
      way: way ? layText(way, { size: 12, limit: 230 }) : undefined,
      items:
        own?.items.map(({ text, line: number }) => ({ block: small(text, 210), line: number })) ??
        [],
      color: own?.color,
      line: own?.line ?? 0,
    };
  };
  const middle = wordsOf('confusion');
  const inner = [middle.name, ...middle.items.map(({ block }) => block)];
  const rx = Math.max(74, widthOf(inner) / 2 + 26);
  const ry = Math.max(44, heightOf(inner, 3) / 2 + 24);
  const corners = (Object.keys(PLACES) as Exclude<Domain, 'confusion'>[]).map((id) => ({
    id,
    ...wordsOf(id),
  }));
  const heights = corners.map(
    ({ name, way, items }) =>
      name.height +
      (way?.height ?? 0) +
      items.reduce((sum, { block }) => sum + block.height + 14, 12) +
      30
  );
  const W = Math.max(330, rx + 190);
  // Moves cross the lines beside the words, so every field keeps room for them.
  const H = Math.max(
    190,
    ...heights.map((height) => height + ry * 0.6 + (moves.length > 0 ? 26 : 0))
  );
  const parts: string[] = [];
  for (const { id, name, way, items, color, line: number } of corners) {
    const [cx, cy] = PLACES[id];
    const area = { x: cx * W, y: cy * H, width: W, height: H };
    const ink = textOn(color, theme);

    const isLow = cy === 1;
    const content =
      name.height +
      (way?.height ?? 0) +
      items.reduce((sum, { block }) => sum + block.height + 14, 10);
    let y = isLow ? 2 * H - 16 - content : 16;
    const x = cx === 0 ? 20 : 2 * W - 20;
    const anchor = cx === 0 ? 'start' : 'end';
    const found = [
      rect(area, { fill: color ?? theme.node, stroke: theme.border }),
      drawText(name, x, y, ink, { anchor }),
    ];
    y += name.height;
    if (way) {
      found.push(drawText(way, x, y, ink, { anchor }));
      y += way.height;
    }
    y += 10;
    parts.push(mark(number, found.join('')));
    for (const { block, line: at } of items) {
      const box = {
        x: cx === 0 ? x : x - block.width - 18,
        y,
        width: block.width + 18,
        height: block.height + 8,
      };
      parts.push(
        mark(
          at,
          rect(box, { fill: theme.paper, stroke: theme.border, width: 0.9, round: 4 }) +
            drawText(block, box.x + box.width / 2, y + 4, theme.text)
        )
      );
      y += block.height + 14;
    }
  }
  const count = new Map<string, number>();
  for (const { from, to, text, isDashed, line: number } of moves) {
    const pen = { stroke: theme.ink, width: 1.8, dash: isDashed ? '5 4' : undefined };
    const words = small(text, 130);
    const key = [from, to].sort().join(' ');
    const nth = count.get(key) ?? 0;
    count.set(key, nth + 1);
    let a: Point;
    let b: Point;
    let label: Point;
    if (from === 'confusion' || to === 'confusion') {
      const other = PLACES[(from === 'confusion' ? to : from) as keyof typeof PLACES] ?? [0, 0];
      const [sx, sy] = [other[0] * 2 - 1, other[1] * 2 - 1];
      const near: Point = [W + sx * rx * 0.74, H + sy * ry * 0.74];
      const far: Point = [near[0] + sx * 44, near[1] + sy * 30];
      [a, b] = from === 'confusion' ? [near, far] : [far, near];
      label = [far[0], sy > 0 ? far[1] + 3 : far[1] - words.height - 3];
    } else {
      const [one, two] = [PLACES[from], PLACES[to]];
      if (one[0] === two[0]) {
        // Up or down, near the outer edge.
        const x = (one[0] === 0 ? 34 : 2 * W - 34) + (one[0] === 0 ? nth : -nth) * 26;
        const way = Math.sign(two[1] - one[1]);
        [a, b] = [
          [x, H - way * 26],
          [x, H + way * 26],
        ];
        label = [
          x + (one[0] === 0 ? 1 : -1) * (words.width / 2 + 10),
          H - 4 - words.height - nth * -(words.height + 10),
        ];
      } else {
        const isDiagonal = one[1] !== two[1];
        const y = isDiagonal ? 0 : one[1] === 0 ? 40 + nth * 34 : 2 * H - 40 - nth * 34;
        const way = Math.sign(two[0] - one[0]);
        if (isDiagonal) {
          const down = Math.sign(two[1] - one[1]);
          const [ox, oy] = [W - way * (rx + 46), H - down * (ry * 0.5 + 26)];
          a = [ox, oy];
          b = [2 * W - ox, 2 * H - oy];
          label = [ox, oy - words.height - 6];
        } else {
          [a, b] = [
            [W - way * 32, y],
            [W + way * 32, y],
          ];
          label = [W, y - words.height - 5];
        }
      }
    }
    parts.push(
      mark(
        number,
        line([a, b], pen) +
          arrowHead(a, b, theme.ink, true) +
          (text ? drawText(words, ...label, theme.text, { halo: theme.paper }) : '')
      )
    );
  }
  const top = H - heightOf(inner, 3) / 2;
  parts.push(
    mark(
      middle.line,
      `<ellipse cx="${W}" cy="${H}" rx="${rx}" ry="${ry}" fill="${middle.color ?? theme.soft}" stroke="${theme.border}" stroke-width="1.25"/>` +
        stack(inner, W, top, textOn(middle.color, theme), { gap: 3 })
    )
  );
  return page(parts.join(''), { x: 0, y: 0, width: 2 * W, height: 2 * H }, frame, theme);
};
