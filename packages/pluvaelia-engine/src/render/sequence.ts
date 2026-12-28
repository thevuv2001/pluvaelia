import { blend } from '../core/colors.js';
import type { Frame } from '../core/frame.js';
import type { Actor, Sequence } from '../diagrams/sequence.js';
import type { Area, Point } from './draw.js';
import { arrowHead, circle, line, mark, page, rect, shape } from './draw.js';
import type { Face, ShapeOf } from './structure.js';
import { actor as person, drum, noteShape, plainBox, queue, roundSign } from './structure.js';
import type { Content } from './svg.js';
import { drawText, layText } from './text.js';
import type { Theme } from './theme.js';
import { textOn } from './theme.js';

const HALF = 5;

/** The signs of UML for the parts of a system, above their names. */
const signed =
  (sign: string): ShapeOf =>
  (face) => {
    const round = roundSign(
      38,
      ({ ink, paper }) =>
        `<g fill="${face.color ?? paper}" stroke="${ink}" stroke-width="1.25">${sign}</g>`
    )(face);
    const words = layText(face.label, { bold: true, limit: 150 });
    const height = 42 + words.height;
    return {
      width: Math.max(46, words.width + 8),
      height,
      draw: (x, y, theme) =>
        round.draw(x, y - height / 2 + 19, theme) +
        drawText(words, x, y - height / 2 + 41, theme.text),
    };
  };

const SHAPES: Record<string, ShapeOf> = {
  actor: person,
  participant: plainBox(),
  database: drum,
  queue,
  boundary: signed('<path d="M-19 -13v26M-19 0h7" fill="none"/><circle cx="1" r="13"/>'),
  control: signed('<circle r="14"/><path d="M4 -18l-6 4l6 4" fill="none"/>'),
  entity: signed('<circle r="14"/><path d="M-14 16h28" fill="none"/>'),
};

/** The words of a condition. `after` is the bar that they stand to the right of. */
interface Guard {
  words: ReturnType<typeof layText>;
  after?: number;
}

interface Open {
  name: string;
  guard?: Guard;
  /** The first lifeline inside. */
  first: number;
  top: number;
  left: number;
  right: number;
  /** The left edges of the bars that go through the top of the frame. */
  bars: number[];
  cuts: { y: number; guard?: Guard; line: number }[];
  line: number;
  depth: number;
}

export const drawSequence = (
  { actors, turns, boxes }: Sequence,
  frame: Frame,
  theme: Theme
): Content => {
  const list = [...actors.values()];
  if (list.length === 0) {
    return page('', { x: 0, y: 0, width: 40, height: 20 }, frame, theme);
  }
  const index = new Map(list.map(({ id }, i) => [id, i]));
  const shapes = list.map((one: Actor) => {
    const face: Face = { label: one.label, color: one.color, parts: [] };
    return (SHAPES[one.kind] ?? SHAPES.participant)(face);
  });
  const wordsOf = (text: string, limit = 260) => layText(text, { size: 13, limit });

  // Distances that words need between two lifelines, or beside one.
  const needs: { from: number; to: number; width: number }[] = [];
  let leftSpace = shapes[0].width / 2;
  let rightSpace = shapes.at(-1)!.width / 2;
  const beside = (at: number, width: number, isRight: boolean) => {
    if (isRight ? at === list.length - 1 : at === 0) {
      if (isRight) {
        rightSpace = Math.max(rightSpace, width);
      } else {
        leftSpace = Math.max(leftSpace, width);
      }
    } else {
      needs.push({ from: isRight ? at : at - 1, to: isRight ? at + 1 : at, width: width + 12 });
    }
  };
  for (const [i, { width }] of shapes.entries()) {
    if (i > 0) {
      const isEdge = list[i].box !== list[i - 1].box;
      needs.push({
        from: i - 1,
        to: i,
        width: (shapes[i - 1].width + width) / 2 + (isEdge ? 40 : 24),
      });
    }
  }
  for (const turn of turns) {
    if (turn.type === 'message') {
      const [a, b] = [index.get(turn.from)!, index.get(turn.to)!];
      const { width } = wordsOf(turn.text);
      if (a === b) {
        beside(a, width + 48, true);
      } else {
        needs.push({
          from: Math.min(a, b),
          to: Math.max(a, b),
          width: width + (turn.number ? 54 : 34),
        });
      }
    } else if (turn.type === 'note' || turn.type === 'ref') {
      const at = turn.ids.map((id) => index.get(id)!);
      const { width } = noteShape({ label: turn.text, parts: [] });
      if (turn.type === 'note' && turn.side !== 'over') {
        beside(at[0], width + 22, turn.side === 'right');
      } else if (Math.min(...at) === Math.max(...at)) {
        beside(at[0], width / 2 + 6, true);
        beside(at[0], width / 2 + 6, false);
      } else {
        needs.push({ from: Math.min(...at), to: Math.max(...at), width: width - 30 });
      }
    }
  }
  const x: number[] = [];
  for (const i of list.keys()) {
    x[i] = Math.max(
      0,
      ...needs.filter(({ to }) => to === i).map(({ from, width }) => x[from] + width)
    );
  }

  const boxLabels = boxes.map(({ label }) =>
    layText(label, { size: 12.5, bold: true, limit: 300 })
  );
  const boxHead = boxes.length > 0 ? Math.max(...boxLabels.map(({ height }) => height)) + 12 : 0;
  const headHeight = Math.max(...shapes.map(({ height }) => height));
  const top = boxHead;
  let y = top + headHeight + 14;
  const start = list.map(() => top + headHeight);
  const stop: (number | undefined)[] = list.map(() => undefined);
  /** The bars on each lifeline. `isOwn` marks one that `activate` began, so no reply ends it. */
  const active: { top: number; line: number; isOwn?: boolean }[][] = list.map(() => []);
  const bars: string[] = [];
  const marks: string[] = [];
  const frames: string[] = [];
  const heads: string[] = [];
  const names: string[] = [];
  const open: Open[] = [];
  const isSeen = new Set<number>();
  let far = [x[0] - leftSpace, x.at(-1)! + rightSpace];
  const reach = (left: number, right: number) => {
    far = [Math.min(far[0], left), Math.max(far[1], right)];
    for (const one of open) {
      const pad = 14 + 8 * (open.length - open.indexOf(one) - 1);
      one.left = Math.min(one.left, left - pad);
      one.right = Math.max(one.right, right + pad);
    }
  };
  const drawHead = (i: number, center: number) => {
    const { box: _, line: number } = list[i];
    names.push(mark(number, shapes[i].draw(x[i], center, theme)));
  };
  const edge = (i: number, way: number) => {
    const count = active[i].length;
    return count === 0
      ? x[i]
      : x[i] + (way > 0 ? HALF + (count - 1) * 4 : count > 1 ? -HALF : -HALF);
  };
  const endBar = (i: number, bottom: number, isOwn = false) => {
    const found = active[i].findLastIndex((bar) => Boolean(bar.isOwn) === isOwn);
    const level = found < 0 ? active[i].length - 1 : found;
    const [bar] = level < 0 ? [] : active[i].splice(level, 1);
    if (bar) {
      const area = {
        x: x[i] - HALF + level * 4,
        y: bar.top,
        width: HALF * 2,
        height: Math.max(8, bottom - bar.top),
      };
      // The outer bar lies below the inner one.
      bars.unshift(
        mark(bar.line, rect(area, { fill: list[i].color ?? theme.node, stroke: theme.border }))
      );
    }
  };
  /** The first lifeline that something inside a block stands on. */
  const firstIn = (at: number) => {
    let depth = 0;
    let first = Infinity;
    for (const turn of turns.slice(at + 1)) {
      if (turn.type === 'open') {
        depth += 1;
      }
      if (turn.type === 'close' && depth-- === 0) {
        break;
      }
      if (turn.type === 'message') {
        first = Math.min(first, index.get(turn.from)!, index.get(turn.to)!);
      }
      if ('ids' in turn) {
        first = Math.min(first, ...turn.ids.map((id) => index.get(id)!));
      }
    }
    return Number.isFinite(first) ? first : 0;
  };
  /** Lays the words of a condition between two bars, so that they cover neither. */
  const guardOf = (text: string, first: number, indent: number): Guard | undefined => {
    if (!text) {
      return undefined;
    }
    const after = active[first].length > 0 ? edge(first, 1) + 8 : undefined;
    const next = x.findIndex((_, i) => i > first && active[i].length > 0);
    const room = next < 0 ? Infinity : x[next] - HALF - 8 - (after ?? x[first] - 14 + indent);
    // In less room than this a wrapped condition is harder to read than one across a bar.
    const limit = room < 80 ? 420 : Math.min(420, room);
    return { words: layText(`[${text}]`, { size: 12.5, limit }), after };
  };
  const created = new Set(list.flatMap((one, i) => (one.isCreated ? [i] : [])));
  for (const [at, turn] of turns.entries()) {
    switch (turn.type) {
      case 'message': {
        const [a, b] = [index.get(turn.from)!, index.get(turn.to)!];
        const words = wordsOf(turn.text);
        const isNew = created.has(b) && !isSeen.has(b);
        y += Math.max(words.height + 8, isNew ? shapes[b].height / 2 : 0);
        const pen = { stroke: theme.ink, dash: turn.isDashed ? '5 4' : undefined };
        const found: string[] = [];
        if (a === b) {
          const from = edge(a, 1);
          if (turn.starts) {
            active[b].push({ top: y + 20, line: turn.line });
          }
          const to = edge(a, 1);
          const points: Point[] = [
            [from, y],
            [Math.max(from, to) + 28, y],
            [Math.max(from, to) + 28, y + 20],
            [to, y + 20],
          ];
          found.push(
            line(points, pen),
            arrowHead(points[2], points[3], theme.ink, turn.head === 'solid')
          );
          found.push(
            drawText(words, from + 36, y - words.height / 2 + 9, theme.text, {
              anchor: 'start',
              halo: theme.paper,
            })
          );
          reach(x[a], from + 40 + words.width);
          y += 20;
        } else {
          const way = Math.sign(b - a);
          if (turn.starts) {
            active[b].push({ top: y, line: turn.line });
          }
          const from = edge(a, way);
          let to = edge(b, -way);
          if (isNew) {
            to = x[b] - (way * shapes[b].width) / 2;
            isSeen.add(b);
            drawHead(b, y);
            start[b] = y + shapes[b].height / 2;
          }
          if (turn.head === 'cross') {
            const end = to - way * 12;
            found.push(
              line(
                [
                  [from, y],
                  [end, y],
                ],
                pen
              ),
              line(
                [
                  [end - 5, y - 5],
                  [end + 5, y + 5],
                ],
                { stroke: theme.ink, width: 1.6 }
              ),
              line(
                [
                  [end - 5, y + 5],
                  [end + 5, y - 5],
                ],
                { stroke: theme.ink, width: 1.6 }
              )
            );
          } else {
            found.push(
              line(
                [
                  [from, y],
                  [to, y],
                ],
                pen
              ),
              arrowHead([from, y], [to, y], theme.ink, turn.head === 'solid')
            );
          }
          found.push(
            drawText(words, (from + to) / 2, y - words.height - 3, theme.text, {
              halo: theme.paper,
            })
          );
          reach(Math.min(x[a], x[b]), Math.max(x[a], x[b]));
          if (isNew) {
            y += shapes[b].height / 2;
          }
        }
        if (turn.number !== undefined) {
          const number = layText(String(turn.number), { size: 11, bold: true });
          const at = isNew ? y - shapes[b].height / 2 : a === b ? y - 20 : y;
          found.push(
            circle(x[a], at, 9.5, { fill: theme.ink }),
            drawText(number, x[a], at - number.height / 2, theme.paper)
          );
        }
        if (turn.stops) {
          endBar(a, y);
        }
        marks.push(mark(turn.line, found.join('')));
        y += 14;
        break;
      }
      case 'activate': {
        active[index.get(turn.id)!].push({ top: y, line: turn.line, isOwn: true });
        break;
      }
      case 'deactivate': {
        const i = index.get(turn.id)!;
        const last = turns[at - 1];
        const isDone = last?.type === 'message' && last.stops && last.from === turn.id;
        // The reply just above has ended the bar already, unless `activate` began one more.
        if (!isDone || active[i].some(({ isOwn }) => isOwn)) {
          endBar(i, y - 4, true);
        }
        break;
      }
      case 'stop': {
        const i = index.get(turn.id)!;
        if (stop[i] !== undefined) {
          break;
        }
        while (active[i].length > 0) {
          endBar(i, y - 4);
        }
        y += 4;
        stop[i] = y;
        const pen = { stroke: theme.ink, width: 2 };
        marks.push(
          mark(
            turn.line,
            [1, -1]
              .map((side) =>
                line(
                  [
                    [x[i] - 8, y - 8 * side],
                    [x[i] + 8, y + 8 * side],
                  ],
                  pen
                )
              )
              .join('')
          )
        );
        y += 18;
        break;
      }
      case 'note': {
        const at = turn.ids.map((id) => x[index.get(id)!]);
        const note = noteShape({ label: turn.text, color: turn.color, parts: [] });
        const [low, high] = [Math.min(...at), Math.max(...at)];
        let width = note.width;
        let center = (low + high) / 2;
        if (turn.side === 'right') {
          center = edge(index.get(turn.ids[0])!, 1) + 10 + width / 2;
        } else if (turn.side === 'left') {
          center = edge(index.get(turn.ids[0])!, -1) - 10 - width / 2;
        } else if (high > low) {
          width = Math.max(width, high - low + 50);
        }
        y += 4;
        const body =
          width > note.width
            ? wideNote(
                { x: center - width / 2, y, width, height: note.height },
                turn.text,
                turn.color,
                theme
              )
            : note.draw(center, y + note.height / 2, theme);
        marks.push(mark(turn.line, body));
        reach(center - width / 2, center + width / 2);
        y += note.height + 12;
        break;
      }
      case 'ref': {
        const at = turn.ids.map((id) => x[index.get(id)!]);
        const words = wordsOf(turn.text);
        const [low, high] = [Math.min(...at), Math.max(...at)];
        const width = Math.max(words.width + 70, high - low + 60);
        const area = {
          x: (low + high) / 2 - width / 2,
          y: y + 4,
          width,
          height: words.height + 32,
        };
        marks.push(
          mark(
            turn.line,
            rect(area, { fill: theme.paper, stroke: theme.border }) +
              tab(area, 'ref', theme) +
              drawText(words, area.x + width / 2, area.y + 22, theme.text)
          )
        );
        reach(area.x, area.x + width);
        y += area.height + 16;
        break;
      }
      case 'open': {
        y += 4;
        const first = firstIn(at);
        const label = layText(turn.name, { size: 12, bold: true });
        const guard = guardOf(turn.text, first, label.width + 34);
        open.push({
          name: turn.name,
          guard,
          first,
          top: y,
          left: Infinity,
          right: -Infinity,
          bars: x.flatMap((middle, i) => (active[i].length > 0 ? [middle - HALF] : [])),
          cuts: [],
          line: turn.line,
          depth: open.length,
        });
        y += Math.max(26, (guard?.words.height ?? 0) + 8);
        break;
      }
      case 'else': {
        const guard = guardOf(turn.text, open.at(-1)?.first ?? 0, 12);
        open.at(-1)?.cuts.push({ y: y + 2, guard, line: turn.line });
        y += Math.max(26, (guard?.words.height ?? 0) + 8);
        break;
      }
      case 'close': {
        const one = open.pop();
        if (!one) {
          break;
        }
        const label = layText(one.name, { size: 12, bold: true });
        const corner = label.width + 20;
        let left = Number.isFinite(one.left) ? one.left : x[0] - 40;
        // The name of the frame stands before a bar, not on it.
        for (const bar of one.bars.toReversed()) {
          if (left < bar + HALF * 2 && left + corner + 6 > bar) {
            left = bar - corner - 6;
          }
        }
        const startOf = ({ after = -Infinity }: Guard, indent: number) =>
          Math.max(left + indent, after);
        let right = Number.isFinite(one.right) ? one.right : x.at(-1)! + 40;
        right = Math.max(right, left + corner + 26);
        const { guard } = one;
        if (guard) {
          right = Math.max(right, startOf(guard, corner + 14) + guard.words.width + 12);
        }
        for (const cut of one.cuts) {
          if (cut.guard) {
            right = Math.max(right, startOf(cut.guard, 12) + cut.guard.words.width + 12);
          }
        }
        const area = { x: left, y: one.top, width: right - left, height: y - one.top };
        const found = [rect(area, { stroke: theme.border })];
        const texts = [tab(area, one.name, theme)];
        if (guard) {
          texts.push(
            drawText(guard.words, startOf(guard, corner + 14), one.top + 4, theme.text, {
              anchor: 'start',
              halo: theme.paper,
            })
          );
        }
        for (const cut of one.cuts) {
          found.push(
            line(
              [
                [left, cut.y],
                [right, cut.y],
              ],
              { stroke: theme.border, dash: '6 4' }
            )
          );
          if (cut.guard) {
            texts.push(
              mark(
                cut.line,
                drawText(cut.guard.words, startOf(cut.guard, 12), cut.y + 4, theme.text, {
                  anchor: 'start',
                  halo: theme.paper,
                })
              )
            );
          }
        }
        frames.push(mark(one.line, found.join('')));
        heads.push(mark(one.line, texts.join('')));
        reach(left, right);
        y += 14;
        break;
      }
      case 'divider': {
        const words = layText(turn.text, { size: 13, bold: true });
        const [left, right] = [x[0] - 30, x.at(-1)! + 30];
        const middle = (left + right) / 2;
        const area = {
          x: middle - words.width / 2 - 14,
          y: y + 6,
          width: words.width + 28,
          height: words.height + 8,
        };
        const level = area.y + area.height / 2;
        marks.push(
          mark(
            turn.line,
            line(
              [
                [left, level - 1.5],
                [right, level - 1.5],
              ],
              { stroke: theme.border }
            ) +
              line(
                [
                  [left, level + 1.5],
                  [right, level + 1.5],
                ],
                { stroke: theme.border }
              ) +
              rect(area, { fill: theme.node, stroke: theme.border }) +
              drawText(words, middle, area.y + 4, theme.text)
          )
        );
        far = [Math.min(far[0], left), Math.max(far[1], right)];
        y += area.height + 20;
        break;
      }
      case 'delay': {
        const words = layText(turn.text || '···', { size: 13 });
        marks.push(
          mark(
            turn.line,
            drawText(words, (x[0] + x.at(-1)!) / 2, y + 6, theme.text, { halo: theme.paper })
          )
        );
        y += words.height + 16;
        break;
      }
    }
  }
  for (const [i, bars_] of active.entries()) {
    while (bars_.length > 0) {
      endBar(i, y - 4);
    }
  }
  const bottom = y + 6;
  const lines: string[] = [];
  for (const i of list.keys()) {
    if (!created.has(i)) {
      drawHead(i, top + headHeight - shapes[i].height / 2);
    }
    const end = stop[i] ?? bottom;
    lines.push(
      line(
        [
          [x[i], start[i]],
          [x[i], end],
        ],
        { stroke: theme.border, dash: '5 5', width: 1 }
      )
    );
    // The names stand below too, so that a long diagram can be read from its end.
    if (stop[i] === undefined && bottom - top > 420) {
      drawHead(i, bottom + shapes[i].height / 2);
    }
  }
  const total = bottom + (bottom - top > 420 ? headHeight : 4);
  const back = boxes.flatMap(({ color, line: number }, b) => {
    const own = list.flatMap((one, i) => (one.box === b ? [i] : []));
    if (own.length === 0) {
      return [];
    }
    const left = Math.min(...own.map((i) => x[i] - shapes[i].width / 2)) - 12;
    const right = Math.max(...own.map((i) => x[i] + shapes[i].width / 2)) + 12;
    const half = Math.max(right - left, boxLabels[b].width + 16) / 2;
    const middle = (left + right) / 2;
    far = [Math.min(far[0], middle - half), Math.max(far[1], middle + half)];
    return [
      mark(
        number,
        rect(
          { x: middle - half, y: 0, width: half * 2, height: total + 10 },
          {
            fill: color ? blend(color, theme.paper, 0.55) : 'none',
            stroke: theme.border,
            width: 0.8,
          }
        ) + drawText(boxLabels[b], middle, 5, textOn(color, theme))
      ),
    ];
  });
  // A frame is in front of the bars, as in other tools: its lines go across them unbroken.
  const body = [...back, ...lines, ...bars, ...frames, ...marks, ...heads, ...names].join('');
  const area: Area = {
    x: far[0],
    y: 0,
    width: far[1] - far[0],
    height: total + (boxes.length > 0 ? 10 : 0),
  };
  return page(body, area, frame, theme);
};

/** The corner of a frame that carries its name. */
const tab = ({ x, y }: Area, name: string, theme: Theme): string => {
  const words = layText(name, { size: 12, bold: true });
  const width = words.width + 20;
  return (
    shape(
      [
        [x, y],
        [x + width, y],
        [x + width, y + 13],
        [x + width - 8, y + 21],
        [x, y + 21],
      ],
      { fill: theme.node, stroke: theme.border }
    ) + drawText(words, x + 8, y + 2.5, theme.text, { anchor: 'start' })
  );
};

const wideNote = (
  { x, y, width, height }: Area,
  text: string,
  color: string | undefined,
  theme: Theme
): string => {
  const words = layText(text, { size: 12.5, limit: width - 24 });
  return (
    shape(
      [
        [x, y],
        [x + width - 9, y],
        [x + width, y + 9],
        [x + width, y + height],
        [x, y + height],
      ],
      { fill: color ?? theme.soft, stroke: theme.border, width: 1 }
    ) +
    line(
      [
        [x + width - 9, y],
        [x + width - 9, y + 9],
        [x + width, y + 9],
      ],
      { stroke: theme.border, width: 1 }
    ) +
    drawText(words, x + width / 2, y + (height - words.height) / 2, textOn(color, theme))
  );
};
