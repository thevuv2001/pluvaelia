import { blend } from '../core/colors.js';
import type { Frame } from '../core/frame.js';
import type { Item } from '../core/outline.js';
import type { Widget } from '../diagrams/wireframe.js';
import type { Area } from './draw.js';
import { circle, heightOf, line, mark, page, rect, shape, widthOf } from './draw.js';
import type { Content } from './svg.js';
import { drawText, layText } from './text.js';
import type { Theme } from './theme.js';
import { textOn } from './theme.js';

interface Laid {
  width: number;
  height: number;
  /** Grows to the width that there is. */
  isWide?: boolean;
  draw: (area: Area) => string;
}

const GAP = 12;
const FIELD = 30;
const isOn = (value: string | undefined) => /^(?:on|yes|true|x|1)$/i.test(value ?? '');
const small = (text: string, bold = false, limit = 420) => layText(text, { size: 13, bold, limit });
const share = (value: string | undefined) =>
  Math.min(1, Math.max(0, (Number.parseFloat(value ?? '') || 0) / 100));

/** The fields of a screen, each with a label of the same width in front. */
const FIELDS = new Set(['input', 'password', 'select', 'area', 'slider', 'progress']);

const column = (widgets: Widget[], theme: Theme): Laid => {
  const labels = widgets.filter(({ kind, label }) => FIELDS.has(kind) && label);
  const inset = labels.length > 0 ? widthOf(labels.map(({ label }) => small(label))) + 14 : 0;
  const parts = widgets.map((widget) => layWidget(widget, theme, inset));
  return {
    width: Math.max(0, ...parts.map(({ width }) => width)),
    height: parts.reduce((sum, { height }) => sum + height + GAP, -GAP),
    isWide: true,
    draw: ({ x, y, width }) => {
      let at = y;
      return parts
        .map((part) => {
          const drawn = part.draw({
            x,
            y: at,
            width: part.isWide ? width : part.width,
            height: part.height,
          });
          at += part.height + GAP;
          return drawn;
        })
        .join('');
    },
  };
};

const row = (widgets: Widget[], theme: Theme): Laid => {
  const parts = widgets.map((widget) => layWidget(widget, theme, 0));
  const least = parts.reduce((sum, { width }) => sum + width + GAP, -GAP);
  const growing = parts.filter(({ isWide }) => isWide).length;
  const height = Math.max(0, ...parts.map((part) => part.height));
  const isTall = widgets.some(({ kind }) => ['column', 'group', 'window'].includes(kind));
  return {
    width: least,
    height,
    isWide: growing > 0,
    draw: ({ x, y, width }) => {
      const extra = growing > 0 ? Math.max(0, width - least) / growing : 0;
      let at = x;
      return parts
        .map((part) => {
          const wide = part.width + (part.isWide ? extra : 0);
          const drawn = part.draw({
            x: at,
            y: isTall ? y : y + (height - part.height) / 2,
            width: wide,
            height: isTall ? height : part.height,
          });
          at += wide + GAP;
          return drawn;
        })
        .join('');
    },
  };
};

const layWidget = (widget: Widget, theme: Theme, inset: number): Laid => {
  const laid = shapeOf(widget, theme, inset);
  return { ...laid, draw: (area) => mark(widget.line, laid.draw(area)) };
};

const shapeOf = (widget: Widget, theme: Theme, inset: number): Laid => {
  const { kind, label, value, color, children } = widget;
  const thin = { stroke: theme.border, width: 1 };
  const faint = blend(theme.text, theme.paper, 0.6);
  switch (kind) {
    case 'page':
    case 'column':
      return column(children, theme);
    case 'row':
      return row(children, theme);
    case 'window': {
      const inner = column(children, theme);
      const title = small(label, true);
      const HEAD = 32;
      return {
        width: Math.max(260, inner.width + 36, title.width + 110),
        height: HEAD + inner.height + 32,
        isWide: true,
        draw: ({ x, y, width, height }) =>
          rect({ x, y, width, height }, { fill: theme.paper, stroke: theme.border, round: 6 }) +
          line(
            [
              [x, y + HEAD],
              [x + width, y + HEAD],
            ],
            thin
          ) +
          [0, 1, 2].map((i) => circle(x + 16 + i * 14, y + HEAD / 2, 4, thin)).join('') +
          drawText(title, x + width / 2, y + (HEAD - title.height) / 2, theme.text) +
          inner.draw({ x: x + 18, y: y + HEAD + 16, width: width - 36, height: inner.height }),
      };
    }
    case 'group': {
      const inner = column(children, theme);
      const title = small(label, true);
      const top = label ? title.height / 2 : 0;
      return {
        width: Math.max(inner.width + 28, title.width + 40),
        height: inner.height + 30 + top,
        isWide: true,
        draw: ({ x, y, width, height }) =>
          rect({ x, y: y + top, width, height: height - top }, { fill: color, ...thin, round: 4 }) +
          (label
            ? rect(
                { x: x + 10, y, width: title.width + 12, height: title.height },
                { fill: theme.paper }
              ) + drawText(title, x + 16, y, theme.text, { anchor: 'start' })
            : '') +
          inner.draw({ x: x + 14, y: y + top + 16, width: width - 28, height: inner.height }),
      };
    }
    case 'divider':
      return {
        width: 40,
        height: 4,
        isWide: true,
        draw: ({ x, y, width }) =>
          line(
            [
              [x, y + 2],
              [x + width, y + 2],
            ],
            thin
          ),
      };
    case 'heading':
    case 'text':
    case 'link': {
      const words =
        kind === 'heading'
          ? layText(label, { size: 17, bold: true, limit: 460 })
          : small(
              kind === 'link'
                ? `<u>${label}</u>`
                : value === undefined
                  ? label
                  : `${label}: ${value}`
            );
      return {
        ...words,
        draw: ({ x, y }) =>
          drawText(words, x, y, color ?? (kind === 'link' ? theme.ink : theme.text), {
            anchor: 'start',
          }),
      };
    }
    case 'button': {
      const words = small(label, true);
      return {
        width: Math.max(76, words.width + 32),
        height: FIELD + 2,
        draw: ({ x, y, width, height }) =>
          rect(
            { x, y, width, height },
            { fill: color ?? theme.node, stroke: theme.border, width: 1.5, round: 5 }
          ) + drawText(words, x + width / 2, y + (height - words.height) / 2, textOn(color, theme)),
      };
    }
    case 'check':
    case 'radio':
    case 'switch': {
      const words = small(label);
      const wide = kind === 'switch' ? 34 : 17;
      const height = Math.max(20, words.height);
      const hasMark = isOn(value);
      return {
        width: wide + 9 + words.width,
        height,
        draw: ({ x, y }) => {
          const middle = y + height / 2;
          const sign =
            kind === 'check'
              ? rect(
                  { x, y: middle - 8, width: 16, height: 16 },
                  { fill: theme.paper, ...thin, round: 2 }
                ) +
                (hasMark
                  ? line(
                      [
                        [x + 3.5, middle],
                        [x + 7, middle + 4],
                        [x + 13, middle - 4.5],
                      ],
                      { stroke: theme.ink, width: 2 }
                    )
                  : '')
              : kind === 'radio'
                ? circle(x + 8, middle, 8, { fill: theme.paper, ...thin }) +
                  (hasMark ? circle(x + 8, middle, 4.2, { fill: theme.ink }) : '')
                : rect(
                    { x, y: middle - 9, width: 34, height: 18 },
                    { fill: hasMark ? theme.ink : theme.paper, ...thin, round: 9 }
                  ) +
                  circle(hasMark ? x + 25 : x + 9, middle, 6, {
                    fill: hasMark ? theme.paper : faint,
                  });
          return (
            sign +
            drawText(words, x + wide + 9, middle - words.height / 2, theme.text, {
              anchor: 'start',
            })
          );
        },
      };
    }
    case 'input':
    case 'password':
    case 'search':
    case 'select':
    case 'area':
    case 'slider':
    case 'progress': {
      const isSearch = kind === 'search';
      const name = small(isSearch ? '' : label);
      const start = isSearch ? 0 : inset > 0 ? inset : label ? name.width + 14 : 0;
      const text =
        kind === 'password' && value
          ? '•'.repeat(Math.min(16, value.length))
          : (value ?? (isSearch ? label : ''));
      const words = small(text, false, 320);
      const isBar = kind === 'slider' || kind === 'progress';
      const height = kind === 'area' ? Math.max(66, words.height + 14) : isBar ? 22 : FIELD;
      const hasSign = kind === 'select' || isSearch;
      return {
        width: start + (isBar ? 170 : Math.max(180, words.width + 24 + (hasSign ? 22 : 0))),
        height,
        isWide: true,
        draw: ({ x, y, width }) => {
          const box = { x: x + start, y, width: width - start, height };
          const top = y + (kind === 'area' ? 7 : (height - words.height) / 2);
          const drawn = [
            drawText(
              name,
              x,
              y + ((kind === 'area' ? FIELD : height) - name.height) / 2,
              theme.text,
              { anchor: 'start' }
            ),
          ];
          if (isBar) {
            const level = y + height / 2;
            const part = share(value) * box.width;
            drawn.push(
              rect({ ...box, y: level - 4, height: 8 }, { fill: theme.paper, ...thin, round: 4 }),
              rect(
                { ...box, y: level - 4, height: 8, width: part },
                { fill: color ?? theme.ink, round: 4 }
              )
            );
            if (kind === 'slider') {
              drawn.push(
                circle(box.x + part, level, 8, { fill: theme.paper, stroke: theme.ink, width: 1.8 })
              );
            }
            return drawn.join('');
          }
          drawn.push(
            rect(box, { fill: color ?? theme.paper, ...thin, round: isSearch ? height / 2 : 4 }),
            drawText(
              words,
              box.x + (isSearch ? 32 : 10),
              top,
              value === undefined ? faint : textOn(color, theme),
              { anchor: 'start' }
            )
          );
          const right = box.x + box.width;
          if (kind === 'select') {
            drawn.push(
              line(
                [
                  [right - 20, y + 12.5],
                  [right - 15, y + 17.5],
                  [right - 10, y + 12.5],
                ],
                { stroke: theme.ink, width: 1.6 }
              )
            );
          } else if (isSearch) {
            drawn.push(
              circle(box.x + 17, y + height / 2 - 1, 5, { stroke: theme.ink, width: 1.4 }),
              line(
                [
                  [box.x + 20.8, y + height / 2 + 2.8],
                  [box.x + 25, y + height / 2 + 7],
                ],
                { stroke: theme.ink, width: 1.4 }
              )
            );
          }
          return drawn.join('');
        },
      };
    }
    case 'image': {
      const words = small(label);
      const [width, height] = (
        /^(\d+)\s*[x×]\s*(\d+)$/i
          .exec(value ?? '')
          ?.slice(1)
          .map(Number) ?? [200, 110]
      ).map((size) => Math.min(900, Math.max(30, size)));
      return {
        width: Math.max(width, words.width + 20),
        height,
        isWide: value === undefined,
        draw: ({ x, y, width: wide }) =>
          rect({ x, y, width: wide, height }, { fill: color ?? theme.soft, ...thin }) +
          line(
            [
              [x, y],
              [x + wide, y + height],
            ],
            { stroke: theme.border, width: 0.6 }
          ) +
          line(
            [
              [x + wide, y],
              [x, y + height],
            ],
            { stroke: theme.border, width: 0.6 }
          ) +
          (label
            ? drawText(words, x + wide / 2, y + (height - words.height) / 2, theme.text, {
                halo: theme.paper,
              })
            : ''),
      };
    }
    case 'menu':
    case 'tabs': {
      const isTabs = kind === 'tabs';
      const chosen = value === undefined ? (isTabs ? 0 : -1) : widget.cells.indexOf(value);
      const cells = widget.cells.map((cell, i) => small(cell, i === chosen));
      return {
        width: cells.reduce((sum, { width }) => sum + width + 28, 0),
        height: FIELD,
        isWide: true,
        draw: ({ x, y, width }) => {
          const low = y + FIELD;
          let at = x;
          const drawn = [
            isTabs ? '' : rect({ x, y, width, height: FIELD }, { fill: theme.soft, ...thin }),
          ];
          for (const [i, cell] of cells.entries()) {
            const wide = cell.width + 28;
            if (isTabs) {
              const isChosen = i === chosen;
              drawn.push(
                shape(
                  [
                    [at, low],
                    [at, y + 2],
                    [at + wide - 4, y + 2],
                    [at + wide - 4, low],
                  ],
                  { fill: isChosen ? theme.paper : theme.node, ...thin }
                ),
                line(
                  isChosen
                    ? [
                        [x, low],
                        [at, low],
                      ]
                    : [
                        [at, low],
                        [at, low],
                      ],
                  thin
                )
              );
              if (isChosen) {
                drawn.push(
                  line(
                    [
                      [at + 1, low],
                      [at + wide - 5, low],
                    ],
                    { stroke: theme.paper, width: 2.5 }
                  ),
                  line(
                    [
                      [at + wide - 4, low],
                      [x + width, low],
                    ],
                    thin
                  )
                );
              }
            } else if (i === chosen) {
              drawn.push(
                line(
                  [
                    [at + 10, low - 5],
                    [at + wide - 10, low - 5],
                  ],
                  { stroke: theme.ink, width: 2 }
                )
              );
            }
            drawn.push(
              drawText(
                cell,
                at + (isTabs ? wide - 4 : wide) / 2,
                y + (FIELD - cell.height) / 2,
                theme.text
              )
            );
            at += wide;
          }
          return drawn.join('');
        },
      };
    }
    case 'table': {
      const rows = widget.rows.map(({ cells }, r) =>
        cells.map((cell) => small(cell, r === 0, 260))
      );
      const count = Math.max(...rows.map((cells) => cells.length));
      const widths = Array.from(
        { length: count },
        (_, c) => Math.max(...rows.map((cells) => cells[c]?.width ?? 0)) + 24
      );
      const heights = rows.map(
        (cells) => heightOf([cells.reduce((a, b) => (b.height > a.height ? b : a))]) + 11
      );
      const least = widths.reduce((sum, width) => sum + width, 0);
      const height = heights.reduce((sum, one) => sum + one, 0);
      return {
        width: least,
        height,
        isWide: true,
        draw: ({ x, y, width }) => {
          const extra = (width - least) / count;
          const drawn = [rect({ x, y, width, height: heights[0] }, { fill: theme.soft })];
          let top = y;
          for (const [r, cells] of rows.entries()) {
            let at = x;
            const words = cells.map((cell, c) => {
              const text = drawText(
                cell,
                at + 12,
                top + (heights[r] - cell.height) / 2,
                theme.text,
                { anchor: 'start' }
              );
              at += widths[c] + extra;
              return text;
            });
            drawn.push(mark(widget.rows[r].line, words.join('')));
            top += heights[r];
            if (r < rows.length - 1) {
              drawn.push(
                line(
                  [
                    [x, top],
                    [x + width, top],
                  ],
                  thin
                )
              );
            }
          }
          let at = x;
          for (const wide of widths.slice(0, -1)) {
            at += wide + extra;
            drawn.push(
              line(
                [
                  [at, y],
                  [at, y + height],
                ],
                thin
              )
            );
          }
          drawn.push(rect({ x, y, width, height }, thin));
          return drawn.join('');
        },
      };
    }
    case 'tree': {
      const items = widget.tree?.items ?? [];
      const names = items.map((item) => small(item.text));
      const ROW = 24;
      const wide = Math.max(0, ...items.map((item, i) => item.level * 20 + 22 + names[i].width));
      const indexOf = (item: Item) => items.indexOf(item);
      return {
        width: wide,
        height: Math.max(ROW, items.length * ROW),
        draw: ({ x, y }) =>
          items
            .map((item, i) => {
              const left = x + item.level * 20;
              const level = y + (i + 0.5) * ROW;
              const parentLevel = item.parent ? y + (indexOf(item.parent) + 0.5) * ROW + 8 : 0;
              const branch = item.parent
                ? line(
                    [
                      [left - 12, parentLevel],
                      [left - 12, level],
                      [left - 1, level],
                    ],
                    { stroke: theme.border, width: 0.8 }
                  )
                : '';
              const sign =
                item.children.length > 0
                  ? rect(
                      { x: left, y: level - 7, width: 14, height: 14 },
                      { fill: theme.paper, ...thin }
                    ) +
                    line(
                      [
                        [left + 3.5, level],
                        [left + 10.5, level],
                      ],
                      { stroke: theme.ink, width: 1.4 }
                    )
                  : circle(left + 7, level, 2.4, { fill: theme.ink });
              return mark(
                item.line,
                branch +
                  sign +
                  drawText(names[i], left + 21, level - names[i].height / 2, theme.text, {
                    anchor: 'start',
                  })
              );
            })
            .join(''),
      };
    }
  }
};

export const drawWireframe = (root: Widget, frame: Frame, theme: Theme): Content => {
  const laid = column(root.children, theme);
  const area = { x: 0, y: 0, width: Math.max(40, laid.width), height: Math.max(20, laid.height) };
  return page(laid.draw(area), area, frame, theme);
};
