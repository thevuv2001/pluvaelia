/* cspell:disable */
import type { Frame } from '../core/frame.js';
import type {
  Block,
  Blocks,
  Machine,
  Networks,
  Packet,
  Stage,
  Step,
  ValueStream,
} from '../diagrams/systems.js';
import type { NodeShape } from '../core/flow.js';
import type { Area, Point } from './draw.js';
import {
  arrowHead,
  curve,
  heightOf,
  labelBox,
  line,
  mark,
  nameBlocks,
  page,
  rect,
  shape,
  stack,
  widthOf,
} from './draw.js';
import type { Face } from './structure.js';
import { actor, drum, pictured, plainBox } from './structure.js';
import type { Content } from './svg.js';
import { drawText, layText } from './text.js';
import type { Theme } from './theme.js';
import { textOn } from './theme.js';
import { around } from './tree.js';

/** The fields of a packet, bit by bit. */
export const drawPacket = ({ fields, bits }: Packet, frame: Frame, theme: Theme): Content => {
  const cell = Math.max(10, Math.min(30, 760 / bits));
  const ROW = 38;
  const HEAD = 18;
  const parts: string[] = [];
  for (const { from, to, text, color, line: number } of fields) {
    const found: string[] = [];
    for (let start = from; start <= to; ) {
      const row = Math.floor(start / bits);
      const end = Math.min(to, (row + 1) * bits - 1);
      const area = {
        x: (start % bits) * cell,
        y: row * (ROW + HEAD) + HEAD,
        width: (end - start + 1) * cell,
        height: ROW,
      };
      const words = layText(text, { size: 13, limit: Math.max(area.width - 6, 30) });
      const fits = words.width <= area.width - 2 && words.height <= ROW;
      found.push(rect(area, { fill: color ?? theme.node, stroke: theme.border }));
      if (fits) {
        found.push(
          drawText(
            words,
            area.x + area.width / 2,
            area.y + (ROW - words.height) / 2,
            textOn(color, theme)
          )
        );
      } else {
        // Too narrow to read across, so the name stands upright.
        const small = layText(text, { size: Math.min(11, cell - 1), limit: 400 });
        const [x, y] = [area.x + area.width / 2, area.y + ROW / 2];
        const size =
          small.width > ROW - 4 ? Math.max(6, (small.size * (ROW - 4)) / small.width) : small.size;
        const upright = layText(text, { size, limit: 400 });
        found.push(
          `<g transform="rotate(-90 ${x} ${y})">${drawText(upright, x, y - upright.height / 2, textOn(color, theme))}</g>`
        );
      }
      const first = layText(String(start), { size: 11 });
      if (start === end) {
        found.push(drawText(first, area.x + area.width / 2, area.y - 16, theme.text));
      } else {
        found.push(
          drawText(first, area.x + 1, area.y - 16, theme.text, { anchor: 'start' }),
          ...(area.width > 34
            ? [
                drawText(
                  layText(String(end), { size: 11 }),
                  area.x + area.width - 1,
                  area.y - 16,
                  theme.text,
                  { anchor: 'end' }
                ),
              ]
            : [])
        );
      }
      start = end + 1;
    }
    parts.push(mark(number, found.join('')));
  }
  const rows = Math.ceil(((fields.at(-1)?.to ?? 0) + 1) / bits);
  return page(
    parts.join(''),
    { x: 0, y: 0, width: bits * cell, height: rows * (ROW + HEAD) },
    frame,
    theme
  );
};

const machineShape = ({ kind, label, color }: Machine): NodeShape => {
  const face: Face = { label, color, icon: kind, parts: [] };
  if (kind === 'person') {
    return actor(face);
  }
  return (kind === 'machine' ? plainBox() : kind === 'database' ? drum : pictured)(face);
};

/** Every network is a bar, with its machines below it. */
export const drawNetworks = (
  { networks, groups, machines, links }: Networks,
  frame: Frame,
  theme: Theme
): Content => {
  const list = [...machines.values()];
  const shapes = new Map(list.map((machine) => [machine, machineShape(machine)]));
  const firstOf = (machine: Machine) =>
    machine.places.length > 0 ? Math.min(...machine.places.map(({ network }) => network)) : -1;
  const lastOf = (machine: Machine) =>
    machine.places.length > 0 ? Math.max(...machine.places.map(({ network }) => network)) : -1;
  const taken = new Map<number, Set<number>>();
  const isFree = (column: number, from: number, to: number) => {
    for (let row = from; row <= to; row++) {
      if (taken.get(row)?.has(column)) {
        return false;
      }
    }
    return true;
  };
  const columnOf = new Map<Machine, number>();
  const put = (machine: Machine, wanted: number) => {
    const [from, to] = [firstOf(machine), Math.max(firstOf(machine), lastOf(machine) - 1)];
    let column = wanted;
    while (!isFree(column, from, to)) {
      column++;
    }
    for (let row = from; row <= to; row++) {
      taken.set(row, (taken.get(row) ?? new Set()).add(column));
    }
    columnOf.set(machine, column);
  };
  for (const row of networks.keys()) {
    const own = list.filter((machine) => firstOf(machine) === row);
    const groupIn = (machine: Machine) =>
      machine.places.find(({ network }) => network === row)?.group ?? -1;
    // Machines of one group stand next to each other.
    const order = own.map(groupIn).filter((group, i, all) => all.indexOf(group) === i);
    own.sort((a, b) => order.indexOf(groupIn(a)) - order.indexOf(groupIn(b)));
    for (const machine of own) {
      put(machine, 0);
    }
  }
  for (const machine of list.filter((one) => firstOf(one) < 0)) {
    const link = links.find(({ from, to }) => from === machine.id || to === machine.id);
    const other = link && machines.get(link.from === machine.id ? link.to : link.from);
    put(machine, (other && columnOf.get(other)) ?? 0);
  }
  const widths: number[] = [];
  const tall: number[] = [];
  for (const machine of list) {
    const { width, height } = shapes.get(machine)!;
    const words = Math.max(
      0,
      ...machine.places.map(({ address }) =>
        address ? layText(address, { size: 12 }).width * 2 + 24 : 0
      )
    );
    const column = columnOf.get(machine)!;
    widths[column] = Math.max(widths[column] ?? 90, width, words);
    const row = firstOf(machine) + 1;
    tall[row] = Math.max(tall[row] ?? 0, height);
  }
  const names = networks.map(({ label, address }) =>
    nameBlocks(label, address ? [address] : [], 170)
  );
  const left = widthOf(names.flat()) + 18;
  const middle: number[] = [];
  let x = left + 16;
  for (const [c, width = 90] of widths.entries()) {
    middle[c] = x + width / 2;
    x += width + 30;
  }
  const right = Math.max(x - 14, left + 160);
  const BAR = 16;
  const ABOVE = 50;
  const BELOW = 34;
  const bars: number[] = [];
  const tops: number[] = [0];
  let y = tall[0] ? tall[0] + BELOW + 6 : 0;
  for (const row of networks.keys()) {
    const hasGroup = groups.some(({ network }) => network === row);
    bars.push(y);
    tops[row + 1] = y + BAR + ABOVE + (hasGroup ? 26 : 0);
    y = tops[row + 1] + (tall[row + 1] ?? 0) + BELOW + (hasGroup ? 8 : 0);
  }
  const boxOf = (machine: Machine): Area => {
    const { width, height } = shapes.get(machine)!;
    const row = firstOf(machine) + 1;
    return {
      x: middle[columnOf.get(machine)!] - width / 2,
      y: tops[row] + ((tall[row] ?? height) - height) / 2,
      width,
      height,
    };
  };
  const pen = { stroke: theme.ink };
  const parts: string[] = [];
  const areas: Area[] = [];
  const lines: string[] = [];
  const bodies: string[] = [];
  for (const [g, { label, color, network, line: number }] of groups.entries()) {
    const own = list.filter(
      (machine) => machine.places.some(({ group }) => group === g) && firstOf(machine) === network
    );
    if (own.length === 0) {
      continue;
    }
    const box = around(own.map(boxOf));
    const name = layText(label, { size: 12.5, bold: true });
    const width = Math.max(box.width + 24, name.width + 24);
    const area = {
      x: box.x - 12,
      y: tops[network + 1] - 26,
      width,
      height: (tall[network + 1] ?? 0) + 36,
    };
    areas.push(area);
    parts.push(
      mark(
        number,
        rect(area, { fill: color ?? 'none', stroke: theme.border, dash: '6 4', round: 6 })
      )
    );
    bodies.push(
      drawText(name, area.x + 10, area.y + 4, textOn(color, theme), {
        anchor: 'start',
        halo: color ?? theme.paper,
      })
    );
  }
  for (const [row, { color, line: number }] of networks.entries()) {
    const area = { x: left, y: bars[row], width: right - left, height: BAR };
    areas.push(area, { x: 0, y: area.y - 12, width: 1, height: 40 });
    bodies.push(
      mark(
        number,
        rect(area, { fill: color ?? theme.node, stroke: theme.border, round: 7 }) +
          stack(names[row], left - 12, area.y + BAR / 2 - heightOf(names[row]) / 2, theme.text, {
            anchor: 'end',
          })
      )
    );
  }
  for (const machine of list) {
    const box = boxOf(machine);
    areas.push(box);
    const at = middle[columnOf.get(machine)!];
    for (const { network, address } of machine.places) {
      const isAbove = network === firstOf(machine);
      const [from, to] = isAbove
        ? [bars[network] + BAR, box.y]
        : [box.y + box.height, bars[network]];
      lines.push(
        line(
          [
            [at, from],
            [at, to],
          ],
          pen
        )
      );
      if (address) {
        const text = layText(address, { size: 12, limit: 300 });
        lines.push(
          drawText(text, at + 6, isAbove ? from + 9 : from + 8, theme.text, {
            anchor: 'start',
            halo: theme.paper,
          })
        );
      }
    }
    bodies.push(mark(machine.line, shapes.get(machine)!.draw(at, box.y + box.height / 2, theme)));
  }
  for (const { from, to, label, isDashed, line: number } of links) {
    const [a, b] = [machines.get(from)!, machines.get(to)!].sort(
      (one, two) => firstOf(one) - firstOf(two)
    );
    const [boxA, boxB] = [boxOf(a), boxOf(b)];
    const [ax, bx] = [middle[columnOf.get(a)!], middle[columnOf.get(b)!]];
    let points: Point[];
    if (firstOf(a) < firstOf(b)) {
      // Beside the line that ties the machine to its network.
      const end = ax === bx ? ax - 14 : bx - 14;
      const start = ax === bx ? end : ax;
      const turn = boxA.y + boxA.height + 14;
      points =
        ax === bx
          ? [
              [start, boxA.y + boxA.height],
              [end, boxB.y],
            ]
          : [
              [start, boxA.y + boxA.height],
              [start, turn],
              [end, turn],
              [end, boxB.y],
            ];
    } else if (Math.abs(columnOf.get(a)! - columnOf.get(b)!) === 1) {
      const [one, two] = ax < bx ? [boxA, boxB] : [boxB, boxA];
      const level = one.y + one.height / 2;
      points = [
        [one.x + one.width, level],
        [two.x, level],
      ];
    } else {
      const low = Math.max(boxA.y + boxA.height, boxB.y + boxB.height) + 14;
      points = [
        [ax, boxA.y + boxA.height],
        [ax, low],
        [bx, low],
        [bx, boxB.y + boxB.height],
      ];
    }
    const text = label ? layText(label, { size: 12 }) : undefined;
    const [p, q] = points.slice(-2);
    parts.push(mark(number, line(points, { ...pen, dash: isDashed ? '5 4' : undefined })));
    if (text) {
      bodies.push(
        drawText(text, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - text.height, theme.text, {
          halo: theme.paper,
        })
      );
    }
  }
  return page(parts.join('') + lines.join('') + bodies.join(''), around(areas), frame, theme);
};

interface Laid {
  block: Block;
  /** The least size, from what is inside. */
  width: number;
  height: number;
  cell: number;
  rows: { height: number; items: { laid: Laid; column: number }[] }[];
  columns: number;
  head: number;
}

const GUTTER = 14;

const layBlock = (block: Block, gap: number, isRoot = false): Laid => {
  const words = layText(block.label, { bold: true, limit: 190 });
  if (block.children.length === 0) {
    const isRound = block.kind === 'circle' || block.kind === 'diamond';
    const factor = isRound ? 1.6 : 1;
    return {
      block,
      width: block.kind === 'space' ? 60 : Math.max(80, words.width * factor + 28),
      height: block.kind === 'space' ? 20 : Math.max(46, words.height * factor + 26),
      cell: 0,
      rows: [],
      columns: 1,
      head: 0,
    };
  }
  const inner = block.children.map((child) => layBlock(child, gap));
  const columns = block.columns || inner.reduce((sum, { block: { span } }) => sum + span, 0);
  const rows: Laid['rows'] = [];
  let column = columns;
  for (const laid of inner) {
    const span = Math.min(columns, laid.block.span);
    if (column + span > columns) {
      rows.push({ height: 0, items: [] });
      column = 0;
    }
    rows.at(-1)!.items.push({ laid, column });
    rows.at(-1)!.height = Math.max(rows.at(-1)!.height, laid.height);
    column += span;
  }
  const cell = Math.max(
    ...inner.map(
      ({ width, block: { span } }) =>
        (width - gap * (Math.min(span, columns) - 1)) / Math.min(span, columns)
    )
  );
  const head = block.label && !isRoot ? words.height + 8 : 0;
  const pad = isRoot ? 0 : GUTTER;
  return {
    block,
    width: Math.max(columns * cell + (columns - 1) * gap + pad * 2, head ? words.width + 28 : 0),
    height: rows.reduce((sum, row) => sum + row.height + gap, -gap) + pad * 2 + head,
    cell,
    rows,
    columns,
    head,
  };
};

const blockBody = (kind: string, area: Area, fill: string, theme: Theme) => {
  const pen = { fill, stroke: theme.border };
  const { x, y, width: w, height: h } = area;
  switch (kind) {
    case 'round':
      return rect(area, { ...pen, round: Math.min(h / 2, 22) });
    case 'circle':
      return `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${fill}" stroke="${theme.border}" stroke-width="1.25"/>`;
    case 'diamond':
      return shape(
        [
          [x + w / 2, y],
          [x + w, y + h / 2],
          [x + w / 2, y + h],
          [x, y + h / 2],
        ],
        pen
      );
    case 'database':
      return curve(
        `M${x} ${y + 7}v${h - 14}a${w / 2} 7 0 0 0 ${w} 0v${14 - h}a${w / 2} 7 0 0 0 ${-w} 0a${w / 2} 7 0 0 0 ${w} 0`,
        pen
      );
    default:
      return rect(area, pen);
  }
};

/** From the edge of one box to the edge of another, with at most two turns. */
const between = (a: Area, b: Area): Point[] => {
  const [ax, ay, bx, by] = [
    a.x + a.width / 2,
    a.y + a.height / 2,
    b.x + b.width / 2,
    b.y + b.height / 2,
  ];
  const lowX = Math.max(a.x, b.x) + 6;
  const highX = Math.min(a.x + a.width, b.x + b.width) - 6;
  const lowY = Math.max(a.y, b.y) + 6;
  const highY = Math.min(a.y + a.height, b.y + b.height) - 6;
  if (lowY <= highY) {
    const y = by >= lowY && by <= highY ? by : (lowY + highY) / 2;
    return bx > ax
      ? [
          [a.x + a.width, y],
          [b.x, y],
        ]
      : [
          [a.x, y],
          [b.x + b.width, y],
        ];
  }
  if (lowX <= highX) {
    const x = bx >= lowX && bx <= highX ? bx : ax >= lowX && ax <= highX ? ax : (lowX + highX) / 2;
    return by > ay
      ? [
          [x, a.y + a.height],
          [x, b.y],
        ]
      : [
          [x, a.y],
          [x, b.y + b.height],
        ];
  }
  const [start, end] = by > ay ? [a.y + a.height, b.y] : [a.y, b.y + b.height];
  const turn = (start + end) / 2;
  return [
    [ax, start],
    [ax, turn],
    [bx, turn],
    [bx, end],
  ];
};

/** Boxes on a grid that the author decides. */
export const drawBlocks = ({ root, byId, arrows }: Blocks, frame: Frame, theme: Theme): Content => {
  if (root.children.length === 0) {
    return page('', { x: 0, y: 0, width: 40, height: 20 }, frame, theme);
  }
  // Arrows need room between the boxes.
  const gap = arrows.length > 0 ? 32 : GUTTER;
  const top = layBlock(root, gap, true);
  const areas = new Map<Block, Area>();
  const parts: string[] = [];
  const place = (laid: Laid, area: Area, isRoot = false) => {
    const { block, rows, columns, head } = laid;
    areas.set(block, area);
    if (block.kind === 'space') {
      return;
    }
    const words = layText(block.label, { bold: true, limit: Math.max(190, area.width - 20) });
    const ink = textOn(block.color, theme);
    if (rows.length === 0) {
      const y = area.y + (area.height - words.height) / 2 + (block.kind === 'database' ? 6 : 0);
      parts.push(
        mark(
          block.line,
          blockBody(block.kind, area, block.color ?? theme.node, theme) +
            drawText(words, area.x + area.width / 2, y, ink)
        )
      );
      return;
    }
    const pad = isRoot ? 0 : GUTTER;
    if (!isRoot) {
      parts.push(
        mark(
          block.line,
          rect(area, {
            fill: block.color ?? 'none',
            stroke: theme.border,
            round: block.kind === 'round' ? 14 : 0,
          }) + (head ? drawText(words, area.x + area.width / 2, area.y + 8, ink) : '')
        )
      );
    }
    const cell = (area.width - pad * 2 - (columns - 1) * gap) / columns;
    // What is left of a tall cell is shared by the rows.
    const extra = Math.max(0, area.height - laid.height) / rows.length;
    let y = area.y + pad + head;
    for (const row of rows) {
      for (const { laid: inner, column } of row.items) {
        const span = Math.min(columns, inner.block.span);
        place(inner, {
          x: area.x + pad + column * (cell + gap),
          y,
          width: span * cell + (span - 1) * gap,
          height: row.height + extra,
        });
      }
      y += row.height + extra + gap;
    }
  };
  const area = { x: 0, y: 0, width: top.width, height: top.height };
  place(top, area, true);
  for (const { from, to, body, right, label, line: source } of arrows) {
    const [a, b] = [byId.get(from), byId.get(to)];
    if (!a || !b || a === b) {
      continue;
    }
    const points = between(areas.get(a)!, areas.get(b)!);
    const text = label ? layText(label, { size: 12, limit: 160 }) : undefined;
    const half = Math.floor(points.length / 2);
    const [p, q] = [points[half - 1], points[half]];
    parts.push(
      mark(
        source.number,
        line(points, { stroke: theme.ink, dash: body === '--' ? undefined : '5 4' }) +
          (right ? arrowHead(points.at(-2)!, points.at(-1)!, theme.ink) : '') +
          (text
            ? p[1] === q[1]
              ? drawText(text, (p[0] + q[0]) / 2, p[1] - text.height - 3, theme.text, {
                  halo: theme.paper,
                })
              : drawText(text, p[0] + 6, (p[1] + q[1]) / 2 - text.height / 2, theme.text, {
                  anchor: 'start',
                  halo: theme.paper,
                })
            : '')
      )
    );
  }
  return page(parts.join(''), area, frame, theme);
};

const KINDS: Record<Step['kind'], { row: number; color: string }> = {
  screen: { row: 0, color: '#ffffff' },
  processor: { row: 0, color: '#e5e7eb' },
  command: { row: 1, color: '#bfdbfe' },
  view: { row: 1, color: '#bbf7d0' },
  event: { row: 2, color: '#fdba74' },
};

/** Steps from left to right: screens above, commands and views between, events below. */
export const drawEventModel = (steps: Step[], frame: Frame, theme: Theme): Content => {
  const keys: string[] = [];
  const keyOf = (step: Step) => `${KINDS[step.kind].row} ${step.lane ?? ''}`;
  for (const step of steps) {
    if (!keys.includes(keyOf(step))) {
      keys.push(keyOf(step));
    }
  }
  keys.sort((a, b) => Number(a[0]) - Number(b[0]));
  const names = keys.map((key) =>
    layText(key.slice(2) || ['Screens', 'Commands and views', 'Events'][Number(key[0])], {
      size: 12.5,
      bold: true,
      limit: 110,
    })
  );
  const words = steps.map(({ item }) => nameBlocks(item.text, item.details, 140));
  const width = Math.max(110, widthOf(words.flat()) + 22);
  const left = widthOf(names) + 26;
  const GAP = 30;
  const heights = keys.map((key) =>
    Math.max(48, ...steps.map((step, i) => (keyOf(step) === key ? heightOf(words[i]) + 20 : 0)))
  );
  const tops: number[] = [];
  let y = 0;
  for (const height of heights) {
    tops.push(y + 24);
    y += height + 48;
  }
  const total = left + steps.length * (width + GAP) + 4;
  const parts: string[] = [];
  for (const [k, name] of names.entries()) {
    parts.push(
      drawText(name, 0, tops[k] + (heights[k] - name.height) / 2, theme.text, { anchor: 'start' }),
      k > 0
        ? line(
            [
              [0, tops[k] - 24],
              [total - GAP, tops[k] - 24],
            ],
            { stroke: theme.border, width: 0.8, dash: '2 4' }
          )
        : ''
    );
  }
  const areaOf = (step: Step): Area => {
    const row = keys.indexOf(keyOf(step));
    return {
      x: left + steps.indexOf(step) * (width + GAP),
      y: tops[row],
      width,
      height: heights[row],
    };
  };
  const boxes: string[] = [];
  for (const [i, step] of steps.entries()) {
    const area = areaOf(step);
    const color = step.item.color ?? KINDS[step.kind].color;
    boxes.push(
      mark(
        step.item.line,
        labelBox(area, words[i], theme, { color, round: step.kind === 'processor' ? 14 : 2 })
      )
    );
    if (!step.from) {
      continue;
    }
    const a = areaOf(step.from);
    const isBack = a.x > area.x;
    const start: Point = [isBack ? a.x : a.x + a.width, a.y + a.height / 2];
    const goal: Point = [area.x + width / 2, 0];
    let points: Point[];
    if (a.y === area.y && steps.indexOf(step) - steps.indexOf(step.from) === 1) {
      points = [start, [area.x, start[1]]];
    } else if (a.y !== area.y && Math.abs(steps.indexOf(step) - steps.indexOf(step.from)) === 1) {
      goal[1] = a.y < area.y ? area.y : area.y + area.height;
      points = [start, [goal[0], start[1]], goal];
    } else {
      const side = start[0] + (isBack ? -GAP / 2 : GAP / 2);
      const isDown = a.y < area.y;
      goal[1] = isDown ? area.y : area.y + area.height;
      const channel = goal[1] + (isDown ? -14 : 14);
      points = [start, [side, start[1]], [side, channel], [goal[0], channel], goal];
    }
    parts.push(
      line(points, { stroke: theme.ink }),
      arrowHead(points.at(-2)!, points.at(-1)!, theme.ink)
    );
  }
  return page(
    parts.join('') + boxes.join(''),
    { x: 0, y: 8, width: total - GAP, height: Math.max(20, y - 16) },
    frame,
    theme
  );
};

const writeTime = (seconds: number): string => {
  const found: string[] = [];
  let rest = Math.round(seconds);
  for (const [unit, size] of [
    ['d', 86400],
    ['h', 3600],
    ['m', 60],
    ['s', 1],
  ] as const) {
    const count = Math.floor(rest / size);
    if (count > 0) {
      found.push(`${count}${unit}`);
      rest -= count * size;
    }
  }
  return found.slice(0, 2).join(' ') || '0s';
};

/** The way of an order from the supplier to the customer, with the time it waits. */
export const drawValueStream = (
  { stages, supplier, customer }: ValueStream,
  frame: Frame,
  theme: Theme
): Content => {
  const GAP = 14;
  const pen = { fill: theme.paper, stroke: theme.border };
  const wordsOf = (stage: Stage) =>
    layText(stage.text, {
      size: 13,
      bold: stage.kind === 'step',
      limit: stage.kind === 'step' ? 150 : 100,
    });
  const detailsOf = (stage: Stage) =>
    stage.details.map((text) => layText(text, { size: 12, limit: 150 }));
  const widths = stages.map((stage) =>
    Math.max(
      stage.kind === 'step' ? 112 : 78,
      wordsOf(stage).width + 22,
      widthOf(detailsOf(stage)) + 20
    )
  );
  const total = widths.reduce((sum, width) => sum + width + GAP, -GAP);
  const parts: string[] = [];
  const hasEnds = supplier ?? customer;
  const factory = (side: 'left' | 'right') => {
    const who = side === 'left' ? supplier : customer;
    if (!who) {
      return { height: 0, width: 0, draw: () => '' };
    }
    const words = nameBlocks(who.text, who.about ? [who.about] : [], 150);
    const width = Math.max(116, widthOf(words) + 24);
    const height = heightOf(words) + 40;
    return {
      width,
      height,
      draw: () => {
        const x = side === 'left' ? 0 : Math.max(total, 300) - width;
        const third = width / 3;
        return mark(
          who.line,
          shape(
            [
              [x, height],
              [x, 0],
              [x + third, 18],
              [x + third, 0],
              [x + third * 2, 18],
              [x + third * 2, 0],
              [x + width, 18],
              [x + width, height],
            ],
            { ...pen, fill: theme.node }
          ) + stack(words, x + width / 2, 26, theme.text)
        );
      },
    };
  };
  const [first, last] = [factory('left'), factory('right')];
  const span = Math.max(total, hasEnds ? Math.max(300, first.width + last.width + 40) : 0);
  const top = hasEnds ? Math.max(first.height, last.height) + 46 : 0;
  parts.push(first.draw(), last.draw());
  const head = Math.max(44, ...stages.map((stage) => wordsOf(stage).height + 24));
  const below = Math.max(
    0,
    ...stages.map((stage) => (stage.details.length > 0 ? heightOf(detailsOf(stage)) + 12 : 0))
  );
  const middle = top + head / 2;
  const ladder = top + head + below + 58;
  const rise = 26;
  let x = (span - total) / 2;
  const [begin, end] = [x, x + total];
  const steps: Point[] = [];
  for (const [i, stage] of stages.entries()) {
    const width = widths[i];
    const words = wordsOf(stage);
    const details = detailsOf(stage);
    const center = x + width / 2;
    const time = layText(writeTime(stage.seconds), { size: 12.5, bold: stage.kind === 'step' });
    const found: string[] = [];
    if (stage.kind === 'step') {
      found.push(
        labelBox({ x, y: top, width, height: head }, [words], theme, { color: stage.color })
      );
      if (details.length > 0) {
        const height = heightOf(details) + 12;
        found.push(
          rect({ x, y: top + head, width, height }, pen),
          stack(details, x + 10, top + head + 6, theme.text, { anchor: 'start' })
        );
      }
    } else {
      const letter = layText('I', { size: 13, bold: true });
      found.push(
        shape(
          [
            [center - 17, middle + 13],
            [center, middle - 17],
            [center + 17, middle + 13],
          ],
          { ...pen, fill: stage.color ?? theme.soft }
        ),
        drawText(letter, center, middle - 7, textOn(stage.color, theme)),
        drawText(words, center, middle + 16, theme.text),
        stack(details, center, middle + 18 + words.height, theme.text)
      );
    }
    const isWait = stage.kind === 'wait';
    const level = isWait ? ladder - rise : ladder;
    steps.push(
      [x - (i > 0 ? GAP / 2 : 0), level],
      [x + width + (i < stages.length - 1 ? GAP / 2 : 0), level]
    );
    found.push(drawText(time, center, isWait ? level - time.height - 3 : level + 4, theme.text));
    parts.push(mark(stage.line, found.join('')));
    x += width + GAP;
  }
  if (steps.length > 0) {
    parts.push(line(steps, { stroke: theme.ink, width: 1.5 }));
    if (supplier) {
      const goal = begin + widths[0] / 2;
      const at = Math.abs(goal - first.width / 2) < 20 ? goal : first.width / 2;
      parts.push(
        line(
          [
            [at, first.height],
            [at, top - 14],
            [begin + widths[0] / 2, top - 14],
            [begin + widths[0] / 2, top - 2],
          ],
          { stroke: theme.ink, width: 1.5 }
        ),
        arrowHead(
          [begin + widths[0] / 2, top - 14],
          [begin + widths[0] / 2, top - 2],
          theme.ink,
          true
        )
      );
    }
    if (customer) {
      const from = end - widths.at(-1)! / 2;
      const usual = Math.max(total, 300) - last.width / 2;
      const at = Math.abs(from - usual) < 20 ? from : usual;
      parts.push(
        line(
          [
            [from, top],
            [from, top - 14],
            [at, top - 14],
            [at, last.height + 2],
          ],
          { stroke: theme.ink, width: 1.5 }
        ),
        arrowHead([at, last.height + 12], [at, last.height + 2], theme.ink, true)
      );
    }
  }
  const sum = (kind: Stage['kind']) =>
    stages.reduce((all, stage) => all + (stage.kind === kind ? stage.seconds : 0), 0);
  const [wait, work] = [sum('wait'), sum('step')];
  const share = wait + work > 0 ? (work / (wait + work)) * 100 : 0;
  const result = layText(
    `Waiting: ${writeTime(wait)} · Working: ${writeTime(work)} · Share of work: ${share.toPrecision(2)}%`,
    { size: 13, limit: 700 }
  );
  parts.push(drawText(result, span / 2, ladder + 36, theme.text));
  const width = Math.max(span, result.width);
  return page(
    parts.join(''),
    { x: (span - width) / 2, y: 0, width, height: ladder + 36 + result.height },
    frame,
    theme
  );
};
