import type { NodeShape } from '../core/flow.js';
import type { TextBlock } from './text.js';
import { drawText, layText, round } from './text.js';
import type { Theme } from './theme.js';
import { textOn } from './theme.js';

export interface Attribute {
  name: string;
  type?: string;
  keys: string[];
  comment?: string;
  isMulti: boolean;
  isDerived: boolean;
  /** What a composite attribute is made of. */
  parts: Attribute[];
  color?: string;
  line: number;
}

export interface Entity {
  id: number;
  label: string;
  attributes: Attribute[];
  color?: string;
  /** Cannot be told apart without the entity it depends on. */
  isWeak: boolean;
  /** Drawn as a diamond, and joins two or more entities. */
  isRelationship: boolean;
  isDeclared: boolean;
  line: number;
}

const small = (text: string, limit = 260) => layText(text, { size: 12.5, limit });

/** Several values as in UML, and a value that is worked out with a slash before it. */
const nameOf = ({ name, isMulti, isDerived }: Attribute) =>
  `${isDerived ? '/' : ''}${name}${isMulti ? ' [*]' : ''}`;

interface Row {
  cells: (TextBlock | undefined)[];
  height: number;
  indent: number;
  color?: string;
  line: number;
}

const rowsOf = (attributes: Attribute[], indent = 0): Row[] =>
  attributes.flatMap((attribute) => {
    const { keys, type, comment, parts, color, line } = attribute;
    const name = nameOf(attribute);
    const cells = [
      keys.length > 0 ? layText(keys.join(', '), { size: 11, bold: true }) : undefined,
      small(keys.includes('PK') ? `<b>${name}</b>` : name),
      type ? small(type) : undefined,
      comment ? small(`<i>${comment}</i>`, 200) : undefined,
    ];
    const height = Math.max(...cells.map((cell) => cell?.height ?? 0)) + 8;
    return [{ cells, height, indent, color, line }, ...rowsOf(parts, indent + 14)];
  });

const line = (theme: Theme, width = 1.25) => `stroke="${theme.border}" stroke-width="${width}"`;

/** A table with a row for each attribute, for the notation with crow's feet. */
export const crowShape = ({ label, attributes, color, isWeak }: Entity): NodeShape => {
  const head = layText(label, { bold: true, limit: 260 });
  const rows = rowsOf(attributes);
  const widths = [0, 1, 2, 3].map((c) =>
    Math.max(0, ...rows.map(({ cells, indent }) => (cells[c]?.width ?? 0) + (c === 1 ? indent : 0)))
  );
  const used = widths.map((width) => (width > 0 ? width + 18 : 0));
  const headHeight = head.height + 16;
  const natural = used.reduce((sum, value) => sum + value, 0);
  const width = Math.max(110, head.width + 32, natural);
  const height = headHeight + rows.reduce((sum, row) => sum + row.height, 0);
  return {
    width,
    height,
    draw: (x, y, theme) => {
      const [left, top] = [x - width / 2, y - height / 2];
      const box = (grow: number, fill: string) =>
        `<rect x="${round(left - grow)}" y="${round(top - grow)}" width="${round(width + grow * 2)}" height="${round(height + grow * 2)}" rx="4" fill="${fill}" ${line(theme)}/>`;
      const parts = [
        isWeak ? box(4, theme.paper) : '',
        box(0, theme.paper),
        rows.length > 0
          ? `<path d="M${round(left)} ${round(top + headHeight)}v${round(4 - headHeight)}a4 4 0 0 1 4 -4h${round(width - 8)}a4 4 0 0 1 4 4v${round(headHeight - 4)}z" fill="${color ?? theme.node}" ${line(theme)}/>`
          : box(0, color ?? theme.node),
        drawText(head, x, top + 8, textOn(color, theme)),
      ];
      // The lines of the grid: one between two columns, and one between two rows.
      const grid: string[] = [];
      let edge = left;
      for (const wide of used.filter((value) => value > 0).slice(0, -1)) {
        edge += wide;
        grid.push(`M${round(edge)} ${round(top + headHeight)}V${round(top + height)}`);
      }
      let rowTop = top + headHeight;
      for (const [
        i,
        { cells, height: tall, indent, color: back, line: number },
      ] of rows.entries()) {
        if (i > 0) {
          grid.push(`M${round(left)} ${round(rowTop)}h${round(width)}`);
        }
        let cellLeft = left + 9;
        const drawn = cells.map((cell, c) => {
          const at = cellLeft + (c === 1 ? indent : 0);
          cellLeft += used[c];
          return cell
            ? drawText(cell, at, rowTop + (tall - cell.height) / 2, textOn(back, theme), {
                anchor: 'start',
              })
            : '';
        });
        parts.push(
          `<g data-line="${number}"><rect x="${round(left + 1)}" y="${round(rowTop)}" width="${round(width - 2)}" height="${round(tall)}" fill="${back ?? 'transparent'}"/>${drawn.join('')}</g>`
        );
        rowTop += tall;
      }
      if (grid.length > 0) {
        parts.push(`<path d="${grid.join('')}" fill="none" ${line(theme, 0.7)}/>`);
      }
      return parts.join('');
    },
  };
};

const OVAL = 32;

interface Oval {
  attribute: Attribute;
  text: TextBlock;
  width: number;
  /** Counted from the middle line of its stack. */
  y: number;
  parts: Oval[];
  size: number;
}

const ovalOf = (attribute: Attribute): Oval => {
  const text = small(
    attribute.keys.includes('PK') ? `<u>${attribute.name}</u>` : attribute.name,
    150
  );
  const parts = attribute.parts.map(ovalOf);
  return {
    attribute,
    text,
    width: Math.max(56, text.width * 1.12 + 26),
    y: 0,
    parts,
    size: Math.max(
      Math.max(OVAL, text.height + 12) + 8,
      parts.reduce((sum, { size }) => sum + size, 0)
    ),
  };
};

/** The attributes stand in stacks left and right, and leave the middle free for the lines. */
export const chenShape = (entity: Entity): NodeShape => {
  const { label, attributes, color, isWeak, isRelationship } = entity;
  const text = layText(label, { bold: !isRelationship, limit: 170 });
  const inner = isRelationship
    ? {
        width: Math.max(90, (text.width + text.height) * 1.3 + 10),
        height: Math.max(54, text.height * 2.1 + 14),
      }
    : { width: Math.max(96, text.width + 34), height: Math.max(42, text.height + 22) };
  const ovals = attributes.map(ovalOf);
  // Corner by corner: above right, below right, above left, below left.
  const corners: Oval[][] = [[], [], [], []];
  const sizeOf = (list: Oval[]) => list.reduce((sum, { size }) => sum + size, 0);
  for (const oval of ovals) {
    const smallest = [0, 2, 1, 3].reduce((best, c) =>
      sizeOf(corners[c]) < sizeOf(corners[best]) ? c : best
    );
    corners[smallest].push(oval);
  }
  const reach = (oval: Oval): number =>
    oval.width + (oval.parts.length > 0 ? 34 + Math.max(...oval.parts.map(reach)) : 0);
  const sideWidth = (side: Oval[]) => (side.length > 0 ? 40 + Math.max(...side.map(reach)) : 0);
  const half =
    inner.width / 2 +
    Math.max(sideWidth(corners.slice(0, 2).flat()), sideWidth(corners.slice(2).flat()));
  const tall = Math.max(
    inner.height / 2,
    ...corners.map((list) => (list.length > 0 ? 8 + sizeOf(list) : 0))
  );
  return {
    width: half * 2,
    height: tall * 2,
    inner,
    draw: (x, y, theme) => {
      const lines: string[] = [];
      const shapes: string[] = [];
      const ellipse = (
        cx: number,
        cy: number,
        rx: number,
        ry: number,
        dash = '',
        fill = theme.paper
      ) =>
        `<ellipse cx="${round(cx)}" cy="${round(cy)}" rx="${round(rx)}" ry="${round(ry)}" fill="${fill}" ${line(theme)}${dash}/>`;
      const put = (oval: Oval, way: number, from: number, middle: number, to: [number, number]) => {
        const { attribute, text: words, width } = oval;
        const cx = from + (way * width) / 2;
        lines.push(`M${round(to[0])} ${round(to[1])}L${round(cx)} ${round(middle)}`);
        const ry = Math.max(OVAL, words.height + 12) / 2;
        const dash = attribute.isDerived ? ' stroke-dasharray="4 3"' : '';
        shapes.push(
          `<g data-line="${attribute.line}">${ellipse(cx, middle, width / 2, ry, dash, attribute.color)}${attribute.isMulti ? ellipse(cx, middle, width / 2 - 3.5, ry - 3.5, '', attribute.color) : ''}${drawText(words, cx, middle - words.height / 2, textOn(attribute.color, theme))}</g>`
        );
        let top = middle - sizeOf(oval.parts) / 2;
        for (const part of oval.parts) {
          put(part, way, from + way * (width + 34), top + part.size / 2, [cx, middle]);
          top += part.size;
        }
      };
      for (const [c, list] of corners.entries()) {
        const way = c < 2 ? 1 : -1;
        const down = c % 2 === 1;
        let edge = y + (down ? 8 : -8);
        for (const oval of list) {
          const middle = edge + ((down ? 1 : -1) * oval.size) / 2;
          put(oval, way, x + way * (inner.width / 2 + 40), middle, [
            x + (way * inner.width) / 4,
            y,
          ]);
          edge += (down ? 1 : -1) * oval.size;
        }
      }
      const outline = (shrink: number, fill: string) => {
        const [w, h] = [inner.width / 2, inner.height / 2];
        if (isRelationship) {
          const [a, b] = [w - shrink * 1.9, h - shrink * 1.1];
          return `<path d="M${round(x)} ${round(y - b)}L${round(x + a)} ${round(y)}L${round(x)} ${round(y + b)}L${round(x - a)} ${round(y)}z" fill="${fill}" ${line(theme)}/>`;
        }
        return `<rect x="${round(x - w + shrink)}" y="${round(y - h + shrink)}" width="${round((w - shrink) * 2)}" height="${round((h - shrink) * 2)}" fill="${fill}" ${line(theme)}/>`;
      };
      const fill = color ?? theme.node;
      return (
        (lines.length > 0
          ? `<path d="${lines.join('')}" fill="none" stroke="${theme.ink}"/>`
          : '') +
        shapes.join('') +
        outline(0, fill) +
        (isWeak ? outline(4, fill) : '') +
        drawText(text, x, y - text.height / 2, textOn(color, theme))
      );
    },
  };
};

/** The words on a relation, with its own attributes below them. */
export const relationLabel = (label: string, attributes: Attribute[]): string | undefined =>
  [label, ...attributes.map((attribute) => `<i>${nameOf(attribute)}</i>`)]
    .filter(Boolean)
    .join('<br>') || undefined;
