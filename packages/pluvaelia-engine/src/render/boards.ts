import { readAmount } from '../core/amount.js';
import { blend, isDark } from '../core/colors.js';
import type { Frame } from '../core/frame.js';
import type { Card, Grid, Part, Parts, Story, StoryMap } from '../diagrams/boards.js';
import type { Area } from './draw.js';
import { circle, heightOf, line, mark, page, rect, stack, widthOf } from './draw.js';
import { seriesColor } from './series.js';
import type { Content } from './svg.js';
import type { TextBlock } from './text.js';
import { drawText, layText } from './text.js';
import type { Theme } from './theme.js';
import { textOn } from './theme.js';

const PAD = 12;

const inkOn = (fill: string) => (isDark(fill) ? '#ffffff' : '#111111');

/** A table, whose cells may hold signs that a line below explains. */
export const drawTable = ({ rows, aligns, marks }: Grid, frame: Frame, theme: Theme): Content => {
  const signs = new Map(marks.map((one, i) => [one.sign, one.color ?? seriesColor(theme, i)]));
  const texts = rows.map(({ cells }, r) =>
    cells.map(({ text }) =>
      layText(text, { bold: r === 0 || signs.has(text), size: 13, limit: 240 })
    )
  );
  const columns: number[] = [];
  const heights = texts.map((row) => {
    for (const [c, text] of row.entries()) {
      columns[c] = Math.max(columns[c] ?? 48, text.width + PAD * 2);
    }
    return Math.max(...row.map(({ height }) => height)) + 14;
  });
  const width = columns.reduce((sum, value) => sum + value, 0);
  const parts: string[] = [];
  let y = 0;
  for (const [r, { cells, line: number }] of rows.entries()) {
    let x = 0;
    const found: string[] = [];
    for (const [c, column] of columns.entries()) {
      const cell = cells[c] ?? { text: '' };
      const text = texts[r][c] as TextBlock | undefined;
      const sign = r > 0 ? signs.get(cell.text) : undefined;
      const fill = cell.color ?? (r === 0 ? theme.node : theme.paper);
      const area = { x, y, width: column, height: heights[r] };
      found.push(rect(area, { fill, stroke: theme.border }));
      const middle = y + heights[r] / 2;
      if (text && sign) {
        found.push(
          circle(x + column / 2, middle, 11.5, { fill: sign }),
          drawText(text, x + column / 2, middle - text.height / 2, inkOn(sign))
        );
      } else if (text) {
        const anchor = aligns[c] ?? (c === 0 || signs.size === 0 ? 'start' : 'middle');
        const at = { start: x + PAD, middle: x + column / 2, end: x + column - PAD }[anchor];
        found.push(
          drawText(text, at, middle - text.height / 2, textOn(cell.color, theme), { anchor })
        );
      }
      x += column;
    }
    parts.push(mark(number, found.join('')));
    y += heights[r];
  }
  let total = width;
  if (marks.length > 0) {
    y += 14;
    let x = 0;
    for (const { sign, text, line: number } of marks) {
      const color = signs.get(sign)!;
      const words = layText(text, { size: 12.5, limit: 260 });
      const letter = layText(sign, { size: 11, bold: true });
      const own = 26 + words.width + 22;
      if (x > 0 && x + own - 22 > Math.max(width, 380)) {
        x = 0;
        y += 24;
      }
      parts.push(
        mark(
          number,
          circle(x + 9, y + 10, 9, { fill: color }) +
            drawText(letter, x + 9, y + 10 - letter.height / 2, inkOn(color)) +
            drawText(words, x + 24, y + 10 - words.height / 2, theme.text, { anchor: 'start' })
        )
      );
      x += own;
      total = Math.max(total, x - 22);
    }
    y += 22;
  }
  return page(parts.join(''), { x: 0, y: 0, width: total, height: y }, frame, theme);
};

const plain = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

/** Numbers in a grid. The more, the stronger the color. */
export const drawHeatmap = ({ rows, unit = '' }: Grid, frame: Frame, theme: Theme): Content => {
  const values = rows
    .slice(1)
    .map(({ cells }) => cells.slice(1).map(({ text }) => (text ? readAmount(text) : Number.NaN)));
  const known = values.flat().filter((value) => !Number.isNaN(value));
  const [low, high] = [Math.min(...known), Math.max(...known)];
  const base = theme.series ? seriesColor(theme, 0) : theme.ink;
  const suffix = unit && (/^[%°]/.test(unit) ? unit : ` ${unit}`);
  const words = values.map((row) =>
    row.map((value) =>
      layText(Number.isNaN(value) ? '' : `${plain.format(value)}${suffix}`, { size: 13 })
    )
  );
  const heads = (rows[0]?.cells ?? [])
    .slice(1)
    .map(({ text }) => layText(text, { size: 13, bold: true, limit: 90 }));
  const names = rows
    .slice(1)
    .map(({ cells }) => layText(cells[0]?.text ?? '', { size: 13, bold: true, limit: 180 }));
  const cell = Math.max(48, widthOf(heads) + 16, widthOf(words.flat()) + 18);
  const left = widthOf(names) + PAD;
  const top = Math.max(0, ...heads.map(({ height }) => height)) + 8;
  const parts = heads.map((text, c) =>
    drawText(text, left + cell * (c + 0.5), top - 8 - text.height, theme.text)
  );
  let y = top;
  for (const [r, row] of values.entries()) {
    const height = Math.max(38, names[r].height + 10);
    const found = [
      drawText(names[r], left - PAD, y + (height - names[r].height) / 2, theme.text, {
        anchor: 'end',
      }),
    ];
    for (const c of heads.keys()) {
      const value = row[c];
      const own = rows[r + 1].cells[c + 1]?.color;
      const isEmpty = value === undefined || Number.isNaN(value);
      const share = high > low ? (value - low) / (high - low) : 0.5;
      const fill = own ?? (isEmpty ? theme.paper : blend(base, theme.paper, 0.06 + share * 0.84));
      const area = { x: left + c * cell, y, width: cell, height };
      found.push(
        rect(area, {
          fill,
          stroke: theme.paper === fill ? theme.border : theme.paper,
          width: theme.paper === fill ? 0.5 : 1.5,
        })
      );
      const text = words[r][c];
      if (text && !isEmpty) {
        found.push(
          drawText(
            text,
            area.x + cell / 2,
            y + (height - text.height) / 2,
            fill.startsWith('#') && fill !== theme.paper ? inkOn(fill) : textOn(own, theme)
          )
        );
      }
    }
    parts.push(mark(rows[r + 1].line, found.join('')));
    y += height;
  }
  return page(
    parts.join(''),
    { x: 0, y: 0, width: left + heads.length * cell, height: y },
    frame,
    theme
  );
};

/** A field with a title and a list. */
interface Field {
  title: TextBlock;
  items: { text: TextBlock; line: number }[];
  height: number;
}

const layField = (part: Part | undefined, name: string, width: number): Field => {
  const title = layText(part?.title ?? name, { bold: true, limit: width - PAD * 2 });
  const items = (part?.items ?? []).map(({ text, line: number }) => ({
    line: number,
    text: layText(text, { size: 13, limit: width - PAD * 2 - 14 }),
  }));
  return {
    title,
    items,
    height: title.height + 26 + items.reduce((sum, { text }) => sum + text.height + 5, 0),
  };
};

const drawField = (
  { title, items }: Field,
  part: Part | undefined,
  area: Area,
  theme: Theme,
  isHead = false
) => {
  const fill = part?.color ?? theme.paper;
  const ink = textOn(part?.color, theme);
  const parts = [rect(area, { fill, stroke: theme.border })];
  if (isHead) {
    parts.push(
      rect(
        { ...area, height: title.height + 16 },
        { fill: part?.color ?? theme.node, stroke: theme.border }
      )
    );
  }
  parts.push(drawText(title, area.x + PAD, area.y + 8, ink, { anchor: 'start' }));
  let y = area.y + title.height + 20;
  for (const { text, line: number } of items) {
    parts.push(
      mark(
        number,
        circle(area.x + PAD + 3, y + 9, 2, { fill: ink }) +
          drawText(text, area.x + PAD + 12, y, ink, { anchor: 'start' })
      )
    );
    y += text.height + 5;
  }
  return part ? mark(part.line, parts.join('')) : parts.join('');
};

export const drawSwot = (parts: Parts, frame: Frame, theme: Theme): Content => {
  const width = 280;
  const names = [
    ['strengths', 'Strengths'],
    ['weaknesses', 'Weaknesses'],
    ['opportunities', 'Opportunities'],
    ['threats', 'Threats'],
  ];
  const fields = names.map(([key, name]) => layField(parts.get(key), name, width));
  const heights = [0, 2].map((i) => Math.max(110, fields[i].height, fields[i + 1].height));
  const body = fields.map((field, i) => {
    const row = Math.floor(i / 2);
    const area = { x: (i % 2) * width, y: row * heights[0], width, height: heights[row] };
    return drawField(field, parts.get(names[i][0]), area, theme, true);
  });
  return page(
    body.join(''),
    { x: 0, y: 0, width: width * 2, height: heights[0] + heights[1] },
    frame,
    theme
  );
};

export const drawCanvas = (parts: Parts, frame: Frame, theme: Theme): Content => {
  const width = 184;
  const field = (key: string, name: string, wide = width) => ({
    key,
    part: parts.get(key),
    field: layField(parts.get(key), name, wide),
  });
  const columns = [
    [field('partners', 'Key partners')],
    [field('activities', 'Key activities'), field('resources', 'Key resources')],
    [field('value', 'Value propositions')],
    [field('relationships', 'Customer relationships'), field('channels', 'Channels')],
    [field('segments', 'Customer segments')],
  ];
  const upper = Math.max(110, ...[1, 3].map((c) => columns[c][0].field.height));
  const lower = Math.max(110, ...[1, 3].map((c) => columns[c][1].field.height));
  const top = Math.max(upper + lower, ...[0, 2, 4].map((c) => columns[c][0].field.height));
  const half = (width * 5) / 2;
  const money = [field('costs', 'Cost structure', half), field('revenue', 'Revenue streams', half)];
  const bottom = Math.max(90, ...money.map((one) => one.field.height));
  const body = columns.flatMap((column, c) =>
    column.map((one, r) => {
      const height = column.length === 1 ? top : r === 0 ? upper : top - upper;
      return drawField(one.field, one.part, { x: c * width, y: r * upper, width, height }, theme);
    })
  );
  body.push(
    ...money.map((one, i) =>
      drawField(one.field, one.part, { x: i * half, y: top, width: half, height: bottom }, theme)
    )
  );
  return page(body.join(''), { x: 0, y: 0, width: width * 5, height: top + bottom }, frame, theme);
};

const CARD = 134;
const GAP = 10;

const drawCard = (
  item: { text: string; details: string[]; color?: string; line: number },
  area: Area,
  theme: Theme,
  isStrong = false
) => {
  const blocks = cardWords(item, area.width, isStrong);
  return mark(
    item.line,
    rect(area, {
      fill: item.color ?? (isStrong ? theme.node : theme.paper),
      stroke: theme.border,
      round: 4,
    }) +
      stack(
        blocks,
        area.x + area.width / 2,
        area.y + (area.height - heightOf(blocks)) / 2,
        textOn(item.color, theme)
      )
  );
};

const cardWords = (
  { text, details }: { text: string; details: string[] },
  width: number,
  isStrong = false
) => [
  layText(text, { size: 13, bold: isStrong, limit: width - 16 }),
  ...details.map((detail) => layText(detail, { size: 11.5, limit: width - 16 })),
];

/** Activities, their steps, and below them the stories of every release. */
export const drawStoryMap = (
  { outline, releases }: StoryMap,
  frame: Frame,
  theme: Theme
): Content => {
  const roots = outline.roots as Story[];
  const steps = roots.flatMap((root) => (root.children.length > 0 ? root.children : [undefined]));
  const names = releases.map((name) => layText(name, { size: 12.5, bold: true, limit: 90 }));
  const left = names.length > 0 ? widthOf(names) + 22 : 0;
  const tall = (items: Story[], isStrong: boolean) =>
    Math.max(40, ...items.map((item) => heightOf(cardWords(item, CARD, isStrong)) + 16));
  const head = tall(roots, true);
  const second = tall(
    steps.filter((step) => step !== undefined),
    false
  );
  const parts: string[] = [];
  let x = left;
  for (const root of roots) {
    const count = Math.max(1, root.children.length);
    parts.push(
      drawCard(root, { x, y: 0, width: count * (CARD + GAP) - GAP, height: head }, theme, true)
    );
    for (const [i, step] of root.children.entries()) {
      parts.push(
        drawCard(
          step,
          { x: x + i * (CARD + GAP), y: head + GAP, width: CARD, height: second },
          theme
        )
      );
    }
    x += count * (CARD + GAP);
  }
  const width = Math.max(CARD, x - GAP);
  let y = head + second + GAP * 2;
  const groups = [...releases, undefined].filter(
    (release) =>
      release !== undefined ||
      outline.items.some((item) => item.level === 2 && !(item as Story).release)
  );
  for (const [g, release] of groups.entries()) {
    parts.push(
      line(
        [
          [0, y + 4],
          [width, y + 4],
        ],
        { stroke: theme.border, dash: '6 4', width: 1 }
      )
    );
    y += 14;
    let deepest = y + 30;
    for (const [i, step] of steps.entries()) {
      let at = y;
      for (const story of step?.children ?? []) {
        if (story.release !== release) {
          continue;
        }
        const height = Math.max(34, heightOf(cardWords(story, CARD)) + 14);
        parts.push(
          drawCard(story, { x: left + i * (CARD + GAP), y: at, width: CARD, height }, theme)
        );
        at += height + 8;
      }
      deepest = Math.max(deepest, at);
    }
    if (release !== undefined) {
      parts.push(drawText(names[g], 0, y + 6, theme.text, { anchor: 'start' }));
    }
    y = deepest + 2;
  }
  return page(parts.join(''), { x: 0, y: 0, width, height: y }, frame, theme);
};

const URGENT = ['#dc2626', '#f97316', '#eab308', '#3b82f6', '#94a3b8'];

export const drawKanban = (columns: Card[], frame: Frame, theme: Theme): Content => {
  const width = 210;
  const parts: string[] = [];
  const laid = columns.map((column) => {
    const cards = column.children.map((card) => {
      const text = layText(card.text, { size: 13, limit: width - 44 });
      const details = card.details.map((detail) =>
        layText(detail, { size: 11.5, limit: width - 44 })
      );
      return {
        card,
        text,
        details,
        height:
          text.height +
          (details.length > 0 ? Math.max(...details.map(({ height }) => height)) + 6 : 0) +
          18,
      };
    });
    const isOver = column.limit !== undefined && column.children.length > column.limit;
    const count = layText(
      column.limit === undefined
        ? String(column.children.length)
        : `${column.children.length}/${column.limit}`,
      { size: 12, bold: isOver }
    );
    const name = layText(column.text, { bold: true, limit: width - 60 });
    const height = name.height + 24 + cards.reduce((sum, card) => sum + card.height + 9, 0) + 6;
    return { column, cards, name, count, isOver, height };
  });
  const height = Math.max(120, ...laid.map((column) => column.height));
  for (const [c, { column, cards, name, count, isOver }] of laid.entries()) {
    const x = c * (width + 12);
    const ink = textOn(column.color, theme);
    parts.push(
      mark(
        column.line,
        rect({ x, y: 0, width, height }, { fill: theme.soft, stroke: theme.border, round: 6 }) +
          (column.color
            ? rect(
                { x: x + 6, y: 6, width: width - 12, height: name.height + 8 },
                { fill: column.color, round: 4 }
              )
            : '') +
          drawText(name, x + 14, 10, ink, { anchor: 'start' }) +
          drawText(count, x + width - 14, 11, isOver && !column.color ? URGENT[0] : ink, {
            anchor: 'end',
          })
      )
    );
    let y = name.height + 24;
    for (const { card, text, details, height: tall } of cards) {
      const area = { x: x + 9, y, width: width - 18, height: tall };
      const own = textOn(card.color, theme);
      const found = [
        rect(area, { fill: card.color ?? theme.paper, stroke: theme.border, round: 4, width: 1 }),
      ];
      if (card.priority !== undefined) {
        found.push(
          rect(
            { x: area.x + 3, y: y + 5, width: 4, height: tall - 10 },
            { fill: URGENT[card.priority], round: 2 }
          )
        );
      }
      found.push(drawText(text, area.x + 13, y + 8, own, { anchor: 'start' }));
      if (details.length > 0) {
        const foot = y + 8 + text.height + 5;
        found.push(drawText(details[0], area.x + 13, foot, own, { anchor: 'start' }));
        if (details.length > 1) {
          const rest = layText(card.details.slice(1).join(' · '), {
            size: 11.5,
            limit: width - 60,
          });
          found.push(drawText(rest, area.x + area.width - 10, foot, own, { anchor: 'end' }));
        }
      }
      parts.push(mark(card.line, found.join('')));
      y += tall + 9;
    }
  }
  return page(
    parts.join(''),
    { x: 0, y: 0, width: Math.max(1, columns.length) * (width + 12) - 12, height },
    frame,
    theme
  );
};
