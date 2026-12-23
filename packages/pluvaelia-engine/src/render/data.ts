import type { Value } from '../core/data.js';
import type { Frame } from '../core/frame.js';
import type { Highlight } from '../diagrams/data.js';
import type { TreeBox } from '../layout/tree.js';
import { layTree, treeBox } from '../layout/tree.js';
import type { Area } from './draw.js';
import { arrowHead, circle, curve, line, mark, page, rect } from './draw.js';
import type { Content } from './svg.js';
import type { TextBlock } from './text.js';
import { drawText, layText } from './text.js';
import type { Theme } from './theme.js';
import { textOn } from './theme.js';
import { around } from './tree.js';

interface Row {
  key?: TextBlock;
  value: TextBlock;
  height: number;
  line: number;
  color?: string;
  /** The table this row points to. */
  child?: number;
}

interface Table {
  rows: Row[];
  keyWidth: number;
  width: number;
  height: number;
}

const HIGHLIGHT = '#fde68a';

/** Words of data are shown as they are, so their marks must not be read as a style. */
const literal = (text: string, bold = false) =>
  layText(text, { size: 13, bold, limit: 260, isPlain: true });

/** Every object or list becomes a table that points to the ones inside it. */
export const drawData = (
  data: Value | undefined,
  highlights: Highlight[],
  frame: Frame,
  theme: Theme
): Content => {
  if (!data) {
    return page('', { x: 0, y: 0, width: 40, height: 20 }, frame, theme);
  }
  const colorOf = (path: string[]) => {
    const found = highlights.find((one) => one.path.join('\0') === path.join('\0'));
    return found && (found.color ?? HIGHLIGHT);
  };
  const build = (value: Value, path: string[]): TreeBox<Table> => {
    const children: TreeBox<Table>[] = [];
    const rows = (value.entries ?? [{ key: '', value, line: value.line }]).map((entry): Row => {
      const own = [...path, entry.key];
      const inner = entry.value.entries;
      const isTable = value.entries && inner && inner.length > 0;
      const text = inner ? (entry.value.isList ? '[ ]' : '{ }') : (entry.value.text ?? '');
      const key = value.entries && !value.isList ? literal(entry.key, true) : undefined;
      const shown = isTable ? layText('') : literal(text);
      return {
        key,
        value: shown,
        height: Math.max(key?.height ?? 0, shown.height, 19) + 7,
        line: entry.line,
        color: colorOf(own),
        child: isTable ? children.push(build(entry.value, own)) - 1 : undefined,
      };
    });
    if (rows.length === 0) {
      rows.push({ value: literal(value.isList ? '[ ]' : '{ }'), height: 26, line: value.line });
    }
    const keyWidth = Math.max(0, ...rows.map(({ key }) => (key ? key.width + 20 : 0)));
    const width =
      keyWidth +
      Math.max(26, ...rows.map((row) => (row.value.width > 0 ? row.value.width + 20 : 26)));
    const height = rows.reduce((sum, row) => sum + row.height, 0);
    return treeBox({ rows, keyWidth, width, height }, height, width, children);
  };
  const top = build(data, []);
  layTree(top, { gap: 16, levelGap: 48 });
  const parts: string[] = [];
  const lines: string[] = [];
  const areas: Area[] = [];
  const draw = (box: TreeBox<Table>) => {
    const { rows, keyWidth, width, height } = box.item;
    const x = box.start;
    const area = { x, y: box.middle - height / 2, width, height };
    areas.push(area);
    parts.push(rect(area, { fill: theme.paper, stroke: 'none', round: 5 }));
    let y = area.y;
    for (const [i, row] of rows.entries()) {
      const ink = textOn(row.color, theme);
      const middle = y + row.height / 2;
      const found: string[] = [];
      if (row.key) {
        found.push(
          rect(
            { x: x + 1, y: y + 0.5, width: keyWidth - 1, height: row.height - 1 },
            { fill: row.color ?? theme.node }
          ),
          drawText(row.key, x + 10, middle - row.key.height / 2, ink, { anchor: 'start' })
        );
      }
      if (row.color) {
        found.unshift(
          rect(
            { x: x + 1, y: y + 0.5, width: width - 2, height: row.height - 1 },
            { fill: row.color }
          )
        );
      }
      found.push(
        drawText(row.value, x + keyWidth + 10, middle - row.value.height / 2, ink, {
          anchor: 'start',
        })
      );
      parts.push(mark(row.line, found.join('')));
      if (i > 0) {
        parts.push(
          line(
            [
              [x, y],
              [x + width, y],
            ],
            { stroke: theme.border, width: 0.8 }
          )
        );
      }
      if (row.child !== undefined) {
        const child = box.children[row.child];
        const start = x + keyWidth + (width - keyWidth) / 2;
        const bend = (x + width + child.start) / 2;
        const end = child.start - 1;
        lines.push(
          circle(start, middle, 3, { fill: theme.ink }),
          curve(
            `M${start.toFixed(2)} ${middle.toFixed(2)}H${(x + width).toFixed(2)}C${bend.toFixed(2)} ${middle.toFixed(2)} ${bend.toFixed(2)} ${child.middle.toFixed(2)} ${end.toFixed(2)} ${child.middle.toFixed(2)}`,
            { stroke: theme.ink, dash: '4 3' }
          ),
          arrowHead([end - 10, child.middle], [end, child.middle], theme.ink, true)
        );
      }
      y += row.height;
    }
    if (keyWidth > 0) {
      parts.push(
        line(
          [
            [x + keyWidth, area.y],
            [x + keyWidth, area.y + height],
          ],
          { stroke: theme.border, width: 0.8 }
        )
      );
    }
    parts.push(rect(area, { stroke: theme.border, round: 5 }));
    box.children.forEach(draw);
  };
  draw(top);
  return page(parts.join('') + lines.join(''), around(areas), frame, theme);
};
