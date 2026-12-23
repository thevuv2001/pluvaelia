import type { Frame } from '../core/frame.js';
import type { Branch, Cause, Tree } from '../diagrams/trees.js';
import type { TreeBox } from '../layout/tree.js';
import { layTree, treeBox } from '../layout/tree.js';
import type { Area } from './draw.js';
import {
  circle,
  curve,
  heightOf,
  labelBox,
  line,
  mark,
  nameBlocks,
  page,
  shape,
  stack,
  widthOf,
} from './draw.js';
import type { Content } from './svg.js';
import { drawText, layText } from './text.js';
import type { Theme } from './theme.js';
import { around, drawBoxTree } from './tree.js';

const EMPTY: Area = { x: 0, y: 0, width: 40, height: 20 };
const precise = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 3 });
const GATE = 40;

const writeChance = (chance: number) =>
  chance >= 0.001 || chance === 0 ? `${precise.format(chance * 100)}%` : chance.toExponential(2);

/** Events with the gates that join their causes. */
export const drawFaultTree = ({ outline }: Tree, frame: Frame, theme: Theme): Content => {
  const [root] = outline.roots as Cause[];
  if (!root) {
    return page('', EMPTY, frame, theme);
  }
  const wordsOf = (item: Cause) =>
    nameBlocks(
      item.text,
      [...item.details, ...(item.chance === undefined ? [] : [writeChance(item.chance)])],
      150
    );
  const build = (item: Cause): TreeBox<Cause> => {
    const words = wordsOf(item);
    return treeBox(
      item,
      Math.max(90, widthOf(words) + 24),
      heightOf(words) + 18 + 12 + GATE,
      item.children.map(build)
    );
  };
  const top = build(root);
  layTree(top, { gap: 22, levelGap: 34 });
  const pen = { fill: theme.paper, stroke: theme.border, width: 1.4 };
  const parts: string[] = [];
  const areas: Area[] = [];
  const draw = (box: TreeBox<Cause>) => {
    const { item, middle: x, start } = box;
    const words = wordsOf(item);
    const height = heightOf(words) + 18;
    const area = { x: x - box.across / 2, y: start, width: box.across, height };
    areas.push({ ...area, height: box.along });
    const y = start + height + 12;
    const found = [
      line(
        [
          [x, start + height],
          [x, y],
        ],
        pen
      ),
      labelBox(area, words, theme, { color: item.color }),
    ];
    const foot = y + GATE;
    if (!item.gate) {
      found.push(
        item.isOpen
          ? shape(
              [
                [x, y],
                [x + 18, y + 18],
                [x, y + 36],
                [x - 18, y + 18],
              ],
              pen
            )
          : circle(x, y + 16, 16, pen)
      );
    } else if (item.gate.name === 'and') {
      found.push(curve(`M${x - 18} ${foot}v-22a18 18 0 0 1 36 0v22z`, pen));
    } else {
      found.push(
        curve(
          `M${x - 18} ${foot}c0 -20 4 -30 18 -${GATE}c14 10 18 20 18 ${GATE}c-9 -8 -27 -8 -36 0z`,
          pen
        )
      );
      if (item.gate.name === 'vote') {
        const text = layText(`${item.gate.need}/${item.children.length}`, { size: 12 });
        found.push(drawText(text, x, y + 14, theme.text));
      }
    }
    parts.push(mark(item.line, found.join('')));
    const last = box.children.length - 1;
    if (last >= 0) {
      const turn = box.children[0].start - 17;
      parts.push(
        line(
          [
            [x, foot - (item.gate?.name === 'and' ? 0 : 6)],
            [x, turn],
          ],
          pen
        )
      );
      if (last > 0) {
        parts.push(
          line(
            [
              [box.children[0].middle, turn],
              [box.children[last].middle, turn],
            ],
            pen
          )
        );
      }
      for (const child of box.children) {
        parts.push(
          line(
            [
              [child.middle, turn],
              [child.middle, child.start],
            ],
            pen
          )
        );
        draw(child);
      }
    }
  };
  draw(top);
  return page(parts.join(''), around(areas), frame, theme);
};

const plain = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

/** Choices as squares, chances as circles and ends as triangles, with what each is worth. */
export const drawDecisionTree = (tree: Tree, frame: Frame, theme: Theme): Content => {
  const [root] = tree.outline.roots as Branch[];
  if (!root?.kind) {
    return drawBoxTree(tree, frame, theme);
  }
  const wayOf = (item: Branch) => {
    const chance = item.chance === undefined ? '' : ` (${plain.format(item.chance * 100)}%)`;
    const amount = item.amount === undefined ? '' : plain.format(item.amount);
    return [
      layText(`${item.text}${chance}`, { size: 12.5, bold: item.isBest, limit: 170 }),
      ...(amount
        ? [layText(`${item.amount! > 0 ? '+' : ''}${amount}`, { size: 12, limit: 170 })]
        : []),
      ...item.details.map((text) => layText(text, { size: 12, limit: 170 })),
    ];
  };
  const valueOf = (item: Branch) =>
    layText(`${plain.format(item.value ?? 0)}${tree.unit ? ` ${tree.unit}` : ''}`, {
      size: 12,
      bold: item.isBest || item === root,
    });
  const build = (item: Branch): TreeBox<Branch> =>
    treeBox(item, item.kind === 'end' ? 40 : 58, 30, item.children.map(build));
  const top = build(root);
  const longest: number[] = [];
  for (const item of tree.outline.items as Branch[]) {
    if (item.level > 0) {
      longest[item.level - 1] = Math.max(longest[item.level - 1] ?? 60, widthOf(wayOf(item)) + 40);
    }
  }
  layTree(top, { gap: 14, levelGap: (level) => longest[level] ?? 0 });
  const question = nameBlocks(root.text, root.details, 170);
  const areas: Area[] = [
    {
      x: -widthOf(question) - 28,
      y: top.middle - heightOf(question) / 2,
      width: widthOf(question),
      height: heightOf(question),
    },
  ];
  const lines: string[] = [];
  const parts: string[] = [
    mark(
      root.line,
      stack(question, -28, top.middle - heightOf(question) / 2, theme.text, { anchor: 'end' })
    ),
  ];
  const draw = (box: TreeBox<Branch>) => {
    const { item, middle: y } = box;
    const x = box.start + (item === root ? 0 : 15);
    const pen = { fill: item.color ?? theme.node, stroke: theme.border, width: 1.4 };
    const value = valueOf(item);
    const isEnd = item.kind === 'end';
    parts.push(
      mark(
        item.line,
        (item.kind === 'choice'
          ? shape(
              [
                [x - 13, y - 13],
                [x + 13, y - 13],
                [x + 13, y + 13],
                [x - 13, y + 13],
              ],
              pen
            )
          : item.kind === 'chance'
            ? circle(x, y, 14, pen)
            : shape(
                [
                  [x - 13, y],
                  [x + 10, y - 12],
                  [x + 10, y + 12],
                ],
                pen
              )) +
          drawText(
            value,
            isEnd ? x + 18 : x + 12,
            isEnd ? y - value.height / 2 : y + 16,
            theme.text,
            {
              anchor: isEnd ? 'start' : 'end',
              halo: theme.paper,
            }
          )
      )
    );
    areas.push({ x: x - 16, y: y - 22, width: isEnd ? 36 + value.width : 32, height: 58 });
    for (const child of box.children) {
      const goal = child.start + 15;
      const bend = x + 34;
      const words = wayOf(child.item);
      const [name, ...rest] = words;
      const start = bend + 4;
      lines.push(
        line(
          [
            [x, y],
            [bend, child.middle],
            [goal, child.middle],
          ],
          {
            stroke: theme.ink,
            width: child.item.isBest ? 2.8 : 1.25,
          }
        )
      );
      parts.push(
        mark(
          child.item.line,
          drawText(name, start, child.middle - name.height - 3, theme.text, {
            anchor: 'start',
            halo: theme.paper,
          }) +
            stack(rest, start, child.middle + 3, theme.text, { anchor: 'start', halo: theme.paper })
        )
      );
      draw(child);
    }
  };
  draw(top);
  return page(lines.join('') + parts.join(''), around(areas), frame, theme);
};
