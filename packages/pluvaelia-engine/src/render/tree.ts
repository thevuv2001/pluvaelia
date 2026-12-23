import type { Frame } from '../core/frame.js';
import type { Item, Link } from '../core/outline.js';
import type { Tree } from '../diagrams/trees.js';
import type { TreeBox } from '../layout/tree.js';
import { layTree, treeBox } from '../layout/tree.js';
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
import { outline as outlineOf } from './shapes.js';
import { seriesColor } from './series.js';
import type { Content } from './svg.js';
import type { TextBlock } from './text.js';
import { drawText, layText } from './text.js';
import type { Theme } from './theme.js';
import { textOn } from './theme.js';

const EMPTY: Area = { x: 0, y: 0, width: 40, height: 20 };

const around = (areas: Area[]): Area => {
  if (areas.length === 0) {
    return EMPTY;
  }
  const x = Math.min(...areas.map((area) => area.x));
  const y = Math.min(...areas.map((area) => area.y));
  return {
    x,
    y,
    width: Math.max(...areas.map((area) => area.x + area.width)) - x,
    height: Math.max(...areas.map((area) => area.y + area.height)) - y,
  };
};

/** Room that a shape needs around its words, beside what a plain box has. */
const roomFor = (shape: string | undefined, width: number, height: number) => {
  if (shape === 'circle') {
    const size = Math.max(56, Math.hypot(width - 20, height - 12) + 10);
    return { width: size, height: size };
  }
  const [across, down] = {
    hexagon: [20, 0],
    pill: [10, 0],
    subprocess: [14, 0],
    database: [0, 16],
    document: [0, 12],
  }[shape ?? ''] ?? [0, 0];
  return { width: width + across, height: height + down };
};

const drawBox = (
  { shape, color }: Item,
  area: Area,
  blocks: TextBlock[],
  theme: Theme,
  stroke = theme.border
): string => {
  if (!shape) {
    return labelBox(area, blocks, theme, { color, stroke });
  }
  const [x, y] = [area.x + area.width / 2, area.y + area.height / 2];
  const shift = { database: 6, document: -5 }[shape] ?? 0;
  return (
    `<g fill="${color ?? theme.node}" stroke="${stroke}" stroke-width="1.25" stroke-linejoin="round">${outlineOf(shape, x, y, area.width, area.height)}</g>` +
    stack(blocks, x, y - heightOf(blocks) / 2 + shift, textOn(color, theme))
  );
};

/** Arrows between boxes of a tree, beside the lines of the tree itself. */
const drawLinks = (links: Link[], areas: Map<Item, Area>, theme: Theme): string =>
  links
    .map(({ from, to, isDashed, label, line: number }) => {
      const [a, b] = [areas.get(from)!, areas.get(to)!];
      const [ay, by] = [a.y + a.height / 2, b.y + b.height / 2];
      const isApart = a.x + a.width < b.x || b.x + b.width < a.x;
      const isRight = !isApart || b.x > a.x;
      const start: Point = [isRight ? a.x + a.width : a.x, ay];
      const end: Point = [isApart && isRight ? b.x : b.x + b.width, by];
      const turn = isApart
        ? end[0] + (isRight ? -20 : 20)
        : Math.max(a.x + a.width, b.x + b.width) + 20;
      const points: Point[] =
        ay === by && isApart ? [start, end] : [start, [turn, ay], [turn, by], end];
      const words = label ? layText(label, { size: 12, limit: 130 }) : undefined;
      return mark(
        number,
        line(points, { stroke: theme.ink, dash: isDashed ? '5 4' : undefined }) +
          arrowHead(points.at(-2)!, end, theme.ink) +
          (words
            ? drawText(words, turn, (ay + by) / 2 - words.height / 2, theme.text, {
                halo: theme.paper,
              })
            : '')
      );
    })
    .join('');

interface Hung {
  item: Item;
  blocks: TextBlock[];
  width: number;
  height: number;
  children: Hung[];
  /** Height with everything below it. */
  tall: number;
  wide: number;
}

const INDENT = 28;
const ROW = 12;

/** Boxes for people and pieces of work. Large groups hang below each other. */
export const drawBoxTree = (
  { outline, direction, isBreakdown }: Tree,
  frame: Frame,
  theme: Theme
): Content => {
  const [root] = outline.roots;
  if (!root) {
    return page('', EMPTY, frame, theme);
  }
  const isDown = direction === 'TB';
  const areas = new Map<Item, Area>();
  const blocksOf = (item: Item) => nameBlocks(item.text, item.details);
  const sizeOf = ({ shape }: Item, blocks: TextBlock[]) =>
    roomFor(shape, Math.max(90, widthOf(blocks) + 26), heightOf(blocks) + 18);
  const hung = new Map<Item, Hung[]>();
  const hang = (item: Item): Hung => {
    const blocks = blocksOf(item);
    const { width, height } = sizeOf(item, blocks);
    const children = item.children.map(hang);
    return {
      item,
      blocks,
      width,
      height,
      children,
      tall: children.reduce((sum, child) => sum + ROW + child.tall, height),
      wide: Math.max(width, ...children.map((child) => child.wide + INDENT)),
    };
  };
  const build = (item: Item): TreeBox<Item> => {
    const { width, height } = sizeOf(item, blocksOf(item));
    const isFlat = item.children.every(({ children }) => children.length === 0);
    const isHung =
      isDown &&
      item.children.length > 0 &&
      (isBreakdown ? item.level >= 1 : isFlat && item.children.length > 3);
    if (isHung) {
      const list = item.children.map(hang);
      hung.set(item, list);
      const wide = Math.max(width, ...list.map((child) => child.wide + INDENT));
      return { ...treeBox(item, wide, height, []), isDeep: true };
    }
    const children = item.children.map(build);
    return isDown ? treeBox(item, width, height, children) : treeBox(item, height, width, children);
  };
  const top = build(root);
  layTree(top, { gap: outline.links.length > 0 ? 46 : 26, levelGap: 40 });

  // The lines run below the boxes to their middle, so that they meet the outline of any shape.
  const lines: string[] = [];
  const boxes: string[] = [];
  const pen = { stroke: theme.border };
  const put = (item: Item, area: Area) => {
    areas.set(item, area);
    boxes.push(mark(item.line, drawBox(item, area, blocksOf(item), theme)));
  };
  const drop = (list: Hung[], x: number, y: number, from: number) => {
    // The rail runs from the box above to the last one that hangs on it.
    let at = y;
    let last = y;
    for (const child of list) {
      at += ROW;
      put(child.item, { x: x + INDENT, y: at, width: child.width, height: child.height });
      last = at + child.height / 2;
      lines.push(
        line(
          [
            [x + 14, last],
            [x + INDENT + child.width / 2, last],
          ],
          pen
        )
      );
      drop(child.children, x + INDENT, at + child.height, last);
      at += child.tall;
    }
    if (list.length > 0) {
      lines.push(
        line(
          [
            [x + 14, from],
            [x + 14, last],
          ],
          pen
        )
      );
    }
  };
  const draw = (box: TreeBox<Item>) => {
    const { width, height } = sizeOf(box.item, blocksOf(box.item));
    const list = hung.get(box.item);
    const area: Area = isDown
      ? {
          x: box.middle - box.across / 2 + (list ? 0 : (box.across - width) / 2),
          y: box.start,
          width,
          height,
        }
      : { x: box.start, y: box.middle - height / 2, width, height };
    put(box.item, area);
    if (list) {
      drop(list, area.x, area.y + height, area.y + height / 2);
    }
    for (const child of box.children) {
      const isList = hung.has(child.item);
      const own = sizeOf(child.item, blocksOf(child.item));
      const x = isList ? child.middle - child.across / 2 + own.width / 2 : child.middle;
      const turn = child.start - 20;
      const middle = area.x + width / 2;
      lines.push(
        line(
          isDown
            ? [
                [middle, box.start + height / 2],
                [middle, turn],
                [x, turn],
                [x, child.start + own.height / 2],
              ]
            : [
                [box.start + width / 2, box.middle],
                [turn, box.middle],
                [turn, child.middle],
                [child.start + own.width / 2, child.middle],
              ],
          pen
        )
      );
      draw(child);
    }
  };
  draw(top);
  const body = lines.join('') + boxes.join('') + drawLinks(outline.links, areas, theme);
  const all = around([...areas.values()]);
  if (outline.links.length > 0) {
    all.width += 26;
  }
  return page(body, all, frame, theme);
};

interface Idea {
  item: Item;
  block: TextBlock[];
  color: string;
}

/** The first line in the middle, and the others to both sides of it. */
export const drawMindmap = ({ outline }: Tree, frame: Frame, theme: Theme): Content => {
  const [root] = outline.roots;
  if (!root) {
    return page('', EMPTY, frame, theme);
  }
  const colorOf = new Map<Item, string>();
  const paintAll = (item: Item, color: string) => {
    colorOf.set(item, item.color ?? color);
    for (const child of item.children) {
      paintAll(child, item.color ?? color);
    }
  };
  for (const [i, item] of root.children.entries()) {
    paintAll(item, theme.series ? seriesColor(theme, i) : theme.ink);
  }
  const build = (item: Item): TreeBox<Idea> => {
    const block = nameBlocks(item.text, item.details, 220);
    const isMain = item.level < 2 || Boolean(item.shape);
    const { width, height } = roomFor(
      item.shape,
      widthOf(block) + (isMain ? 28 : 12),
      heightOf(block) + (isMain ? 16 : 8)
    );
    return treeBox(
      { item, block, color: colorOf.get(item) ?? theme.ink },
      height,
      width,
      item.children.map(build)
    );
  };
  const weigh = (item: Item): number =>
    Math.max(
      1,
      item.children.reduce((sum, child) => sum + weigh(child), 0)
    );
  const total = root.children.reduce((sum, item) => sum + weigh(item), 0);
  const right: Item[] = [];
  const left: Item[] = [];
  let weight = 0;
  for (const item of root.children) {
    (weight < total / 2 || root.children.length < 3 ? right : left).push(item);
    weight += weigh(item);
  }
  const words = [
    layText(root.text, { bold: true, size: 16, limit: 200 }),
    ...nameBlocks('', root.details),
  ];
  const center = roomFor(root.shape, widthOf(words) + 40, heightOf(words) + 26);
  const areas: Area[] = [
    { x: -center.width / 2, y: -center.height / 2, width: center.width, height: center.height },
  ];
  const lines: string[] = [];
  const boxes: string[] = [];
  const side = (items: Item[], way: 1 | -1) => {
    if (items.length === 0) {
      return;
    }
    const top = treeBox<Idea>(
      { item: root, block: words, color: theme.ink },
      center.height,
      center.width / 2,
      items.map(build)
    );
    layTree(top, { gap: 12, levelGap: (level) => (level === 0 ? 56 : 34) });
    const draw = (box: TreeBox<Idea>, level: number) => {
      const { item, block, color } = box.item;
      const [x1, x2] = [box.start, box.start + box.along].map((x) => x * way);
      if (level > 0) {
        const area = {
          x: Math.min(x1, x2),
          y: box.middle - box.across / 2,
          width: box.along,
          height: box.across,
        };
        areas.push(area);
        const isMain = level === 1;
        const fill =
          isMain || item.shape
            ? (item.color ?? (isMain && theme.series ? color : theme.node))
            : undefined;
        boxes.push(
          mark(
            item.line,
            item.shape
              ? drawBox({ ...item, color: fill }, area, block, theme, color)
              : isMain
                ? labelBox(area, block, theme, {
                    color: fill,
                    round: area.height / 2.6,
                    stroke: color,
                  })
                : line(
                    [
                      [area.x, area.y + area.height],
                      [area.x + area.width, area.y + area.height],
                    ],
                    { stroke: color, width: 1.6 }
                  ) + stack(block, area.x + area.width / 2, area.y + 3, theme.text)
          )
        );
      }
      for (const child of box.children) {
        // A line below the words is met at its end, a box in its middle.
        const isLeaf = level > 0 && !child.item.item.shape;
        const isBoxed = level < 2 || Boolean(item.shape);
        const from: Point = [
          isBoxed && level > 0 ? (x1 + x2) / 2 : x2,
          isBoxed ? box.middle : box.middle + box.across / 2,
        ];
        const to: Point = [
          (child.item.item.shape ? child.start + child.along / 2 : child.start) * way,
          isLeaf ? child.middle + child.across / 2 : child.middle,
        ];
        const bend = (x2 + child.start * way) / 2;
        lines.push(
          curve(
            `M${level === 0 ? 0 : from[0].toFixed(2)} ${from[1].toFixed(2)}${level === 0 ? `L${from[0].toFixed(2)} ${from[1].toFixed(2)}` : ''}C${bend.toFixed(2)} ${from[1].toFixed(2)} ${bend.toFixed(2)} ${to[1].toFixed(2)} ${to[0].toFixed(2)} ${to[1].toFixed(2)}`,
            { stroke: child.item.color, width: level === 0 ? 2.4 : 1.6 }
          )
        );
        draw(child, level + 1);
      }
    };
    // The root stands in the middle of both sides.
    const shift = top.middle;
    const move = (box: TreeBox<Idea>) => {
      box.middle -= shift;
      box.children.forEach(move);
    };
    move(top);
    draw(top, 0);
  };
  side(right, 1);
  side(left, -1);
  boxes.push(
    mark(
      root.line,
      root.shape
        ? drawBox(root, areas[0], words, theme, theme.ink)
        : rect(areas[0], {
            fill: root.color ?? theme.paper,
            stroke: theme.ink,
            width: 2,
            round: center.height / 2,
          }) + stack(words, 0, -heightOf(words) / 2, textOn(root.color, theme))
    )
  );
  return page(lines.join('') + boxes.join(''), around(areas), frame, theme);
};

const STEP = 26;

/** Folders and files. */
export const drawFileTree = ({ outline }: Tree, frame: Frame, theme: Theme): Content => {
  const rows = outline.items.map((item) => {
    const isFolder = item.children.length > 0 || item.text.endsWith('/');
    return {
      item,
      isFolder,
      name: layText(item.text, { bold: isFolder, limit: 420 }),
      about: item.details.map((text) => layText(text, { size: 12.5, limit: 420 })),
    };
  });
  const nameEnd = Math.max(0, ...rows.map(({ item, name }) => item.level * STEP + 24 + name.width));
  const parts: string[] = [];
  const middles = new Map<Item, number>();
  let y = 0;
  let width = nameEnd + 12;
  for (const { item, isFolder, name, about } of rows) {
    const height = Math.max(name.height, heightOf(about)) + 9;
    const x = item.level * STEP;
    const middle = y + height / 2;
    middles.set(item, middle);
    const ink = textOn(item.color, theme);
    const icon = isFolder
      ? 'M0 -5h5l1.500 2h7v9h-13.500z'
      : 'M1.500 -7h7l3.500 3.500v10h-10.500zM8.500 -7v3.500h3.500';
    const [wide] = [widthOf(about)];
    width = Math.max(width, nameEnd + 28 + wide);
    parts.push(
      mark(
        item.line,
        (item.color
          ? rect(
              { x: x - 5, y: y + 1, width: 35 + name.width, height: height - 2 },
              { fill: item.color, round: 4 }
            )
          : '') +
          `<g transform="translate(${x} ${middle})">${curve(icon, { stroke: item.color ? ink : theme.ink, width: 1.2, fill: isFolder && !item.color ? theme.soft : 'none' })}</g>` +
          drawText(name, x + 22, middle - name.height / 2, ink, { anchor: 'start' }) +
          stack(about, nameEnd + 28, middle - heightOf(about) / 2, theme.text, { anchor: 'start' })
      )
    );
    y += height;
  }
  const rails = outline.items.flatMap((item) => {
    const last = item.children.at(-1);
    const x = item.level * STEP + 6;
    return last
      ? [
          line(
            [
              [x, middles.get(item)! + 9],
              [x, middles.get(last)!],
            ],
            { stroke: theme.border, width: 1 }
          ),
          ...item.children.map((child) =>
            line(
              [
                [x, middles.get(child)!],
                [x + STEP - 11, middles.get(child)!],
              ],
              { stroke: theme.border, width: 1 }
            )
          ),
        ]
      : [];
  });
  return page(rails.join('') + parts.join(''), { x: 0, y: 0, width, height: y }, frame, theme);
};

const LEAN = 0.45;
const RIB = 24;

/** The problem is the head of a fish, and groups of causes are its bones. */
export const drawFishbone = ({ outline }: Tree, frame: Frame, theme: Theme): Content => {
  const [root] = outline.roots;
  if (!root) {
    return page('', EMPTY, frame, theme);
  }
  const ribs = root.children.map((group, index) => {
    const rows: { item: Item; depth: number; text: TextBlock; y: number }[] = [];
    let y = 18;
    const add = (items: Item[], depth: number) => {
      for (const item of items) {
        const text = layText([item.text, ...item.details].join('<br>'), { size: 13, limit: 190 });
        y += text.height + 9;
        rows.push({ item, depth, text, y });
        add(item.children, depth + 1);
      }
    };
    add(group.children, 0);
    const name = nameBlocks(group.text, group.details, 170);
    const length = y + 26;
    const box = { width: widthOf(name) + 26, height: heightOf(name) + 14 };
    const reach = Math.max(
      box.width / 2 + length * LEAN,
      ...rows.map((row) => row.y * LEAN + row.depth * RIB + row.text.width + 26 + RIB)
    );
    return { group, rows, name, box, length, reach, isTop: index % 2 === 0, x: 0 };
  });
  // Bones of a pair meet the spine at one place.
  let at = 0;
  for (let i = ribs.length - (ribs.length % 2 || 2); i >= 0; i -= 2) {
    const pair = ribs.slice(i, i + 2);
    for (const rib of pair) {
      rib.x = at;
    }
    at -= Math.max(...pair.map(({ reach }) => reach)) + 26;
  }
  const lowest = (isTop: boolean) =>
    Math.max(34, ...ribs.filter((rib) => rib.isTop === isTop).map(({ length }) => length));
  const lengths = { true: lowest(true), false: lowest(false) };
  const parts: string[] = [];
  const areas: Area[] = [];
  const ink = theme.ink;
  for (const { group, rows, name, box, isTop, x } of ribs) {
    const way = isTop ? -1 : 1;
    const length = lengths[String(isTop) as 'true' | 'false'];
    // Causes are read from the group on, so the first one stands next to it.
    const boneAt = (y: number, depth = 0) => x - y * LEAN - depth * RIB;
    const end: Point = [boneAt(length), way * length];
    const found = [line([end, [x, 0]], { stroke: ink, width: 1.6 }), arrowHead(end, [x, 0], ink)];
    const area = {
      x: end[0] - box.width / 2,
      y: isTop ? end[1] - box.height : end[1],
      ...box,
    };
    areas.push(area);
    found.push(labelBox(area, name, theme, { color: group.color, round: 4 }));
    parts.push(mark(group.line, found.join('')));
    for (const { item, depth, text, y } of rows) {
      const right = boneAt(y, depth);
      const left = right - text.width - 14 - (item.children.length > 0 ? RIB : 0);
      const last = item.children.at(-1);
      const lastY = last && rows.find((row) => row.item === last)!.y;
      areas.push({ x: left, y: way * y - text.height, width: text.width, height: text.height });
      parts.push(
        mark(
          item.line,
          line(
            [
              [left, way * y],
              [right, way * y],
            ],
            { stroke: ink }
          ) +
            (lastY
              ? line(
                  [
                    [boneAt(y, depth + 1), way * y],
                    [boneAt(lastY, depth + 1), way * lastY],
                  ],
                  { stroke: ink }
                )
              : '') +
            (item.color
              ? `<rect x="${left - 3}" y="${way * y - text.height - 3}" width="${text.width + 10}" height="${text.height + 2}" rx="4" fill="${item.color}"/>`
              : '') +
            drawText(text, left + 2, way * y - text.height - 1, textOn(item.color, theme), {
              anchor: 'start',
            })
        )
      );
    }
  }
  const head = nameBlocks(root.text, root.details, 170);
  const [width, height] = [widthOf(head) + 44, Math.max(54, heightOf(head) + 30)];
  const start = Math.min(-30, ...areas.map(({ x }) => x));
  const nose = 34;
  parts.push(
    line(
      [
        [start, 0],
        [nose, 0],
      ],
      { stroke: ink, width: 2.5 }
    ),
    mark(
      root.line,
      shape(
        [
          [nose, -height / 2],
          [nose + width - 12, -height / 2],
          [nose + width, 0],
          [nose + width - 12, height / 2],
          [nose, height / 2],
        ],
        { fill: root.color ?? theme.node, stroke: theme.border, width: 1.6 }
      ) + stack(head, nose + (width - 8) / 2, -heightOf(head) / 2, textOn(root.color, theme))
    )
  );
  areas.push({ x: nose, y: -height / 2, width, height }, { x: start, y: 0, width: 1, height: 1 });
  return page(parts.join(''), around(areas), frame, theme);
};

export { around };
