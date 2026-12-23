import type { Frame } from '../core/frame.js';
import type { Axis, Chart, Range, Series } from '../diagrams/chart.js';
import { isPointed, isSliced } from '../diagrams/chart.js';
import { blend, isDark } from '../core/colors.js';
import { seriesColor } from './series.js';
import type { Content } from './svg.js';
import { path } from './svg.js';
import type { TextBlock } from './text.js';
import { drawText, layText, round } from './text.js';
import type { Theme } from './theme.js';

type Point = [number, number];

interface Scale extends Range {
  ticks: number[];
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface Colored extends Series {
  fill: string;
}

const EDGE = 20;
const SMALL = 12;
/** Wider than this, the bars of a chart with few of them look like walls. */
const WIDEST_BAR = 72;
/** Names of categories that lie on their side are at most this long. */
const LONGEST = 190;
const SLANT = (40 * Math.PI) / 180;
const PLOT_WIDTH = 560;
const PLOT_HEIGHT = 320;

const numbers = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const tiny = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 2 });
const write = (value: number): string =>
  value !== 0 && Math.abs(value) < 0.1 ? tiny.format(value) : numbers.format(value);

const small = (text: string, limit = 400) => layText(text, { size: SMALL, limit });

const line = (from: Point, to: Point, color: string, width = 1) =>
  `<path d="${path([from, to])}" stroke="${color}" stroke-width="${width}" fill="none"/>`;

const rect = (a: Point, b: Point, fill: string, stroke: string) => {
  const [x, y] = [Math.min(a[0], b[0]), Math.min(a[1], b[1])];
  const [w, h] = [Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])];
  return `<rect x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${round(h)}" fill="${fill}" stroke="${stroke}"/>`;
};

const dot = ([x, y]: Point, r: number, fill: string, stroke: string, opacity = 1) =>
  `<circle cx="${round(x)}" cy="${round(y)}" r="${round(r)}" fill="${fill}" stroke="${stroke}"${opacity < 1 ? ` fill-opacity="${opacity}"` : ''}/>`;

/** Puts what belongs to one line of code together, so that a click can find that line. */
const group = ({ line: { number } }: Series, body: string) =>
  body && `<g data-line="${number}">${body}</g>`;

const turned = (block: TextBlock, x: number, y: number, angle: number, color: string) =>
  `<g transform="rotate(${angle} ${round(x)} ${round(y)})">${drawText(block, x, y - block.height / 2, color, { anchor: angle === -90 ? 'middle' : 'end' })}</g>`;

const niceStep = (rough: number): number => {
  const power = 10 ** Math.floor(Math.log10(rough));
  const part = rough / power;
  return (part <= 1 ? 1 : part <= 2 ? 2 : part <= 5 ? 5 : 10) * power;
};

/** The range of the author as it is, or round numbers around the values. */
const scaleOf = ({ range }: Axis, values: number[], fromZero: boolean): Scale => {
  let min = range?.min ?? Math.min(...values, ...(fromZero ? [0] : []));
  let max = range?.max ?? Math.max(...values, ...(fromZero ? [0] : []));
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    [min, max] = [0, 1];
  }
  if (min === max) {
    max += 1;
    min -= fromZero ? 0 : 1;
  }
  const step = range?.step ?? niceStep((max - min) / 5);
  if (!range) {
    min = Math.floor(min / step + 1e-9) * step;
    max = Math.ceil(max / step - 1e-9) * step;
    if (!fromZero && values.length > 0) {
      // A point on the edge of the plot is easy to miss.
      min -= min !== 0 && Math.min(...values) - min < step * 0.05 ? step : 0;
      max += max !== 0 && max - Math.max(...values) < step * 0.05 ? step : 0;
    }
  }
  const count = Math.floor((max - min) / step + 1e-9);
  const ticks = Array.from({ length: count + 1 }, (_, i) =>
    Number((min + i * step).toPrecision(12))
  );
  return { min, max, step, ticks };
};

const share = ({ min, max }: Range, value: number) =>
  Math.min(1, Math.max(0, (value - min) / (max - min)));

const widest = (blocks: TextBlock[]) => Math.max(0, ...blocks.map(({ width }) => width));

const highest = (blocks: TextBlock[]) => Math.max(0, ...blocks.map(({ height }) => height));

/** The names of the series with their colors, in rows of at most `limit`. */
const legendOf = (items: { text: string; fill: string }[], limit: number, theme: Theme) => {
  const rows: { block: TextBlock; fill: string; x: number }[][] = [[]];
  let used = 0;
  let width = 0;
  for (const { text, fill } of items) {
    const block = small(text, Math.min(limit - 20, 260));
    if (used > 0 && used + block.width + 20 > limit) {
      rows.push([]);
      used = 0;
    }
    rows.at(-1)!.push({ block, fill, x: used });
    used += block.width + 40;
    width = Math.max(width, used - 20);
  }
  const heights = rows.map((row) => highest(row.map(({ block }) => block)) + 6);
  return {
    width,
    height: heights.reduce((sum, value) => sum + value, 0),
    draw: (left: number, top: number) => {
      let y = top;
      return rows
        .map((row, r) => {
          const drawn = row.map(
            ({ block, fill, x }) =>
              rect([left + x, y + 2], [left + x + 12, y + 14], fill, theme.ink) +
              drawText(block, left + x + 18, y, theme.text, { anchor: 'start' })
          );
          y += heights[r];
          return drawn.join('');
        })
        .join('');
    },
  };
};

const words = (fill: string) => (isDark(fill) ? '#ffffff' : '#111111');

/** Charts with a value axis: columns, bars, lines, areas and points. */
const drawPlot = (chart: Chart, series: Colored[], top: number, theme: Theme): Content => {
  const { kind, horizontal, stacked, categories } = chart;
  const pointed = isPointed(kind);
  const grid = blend(theme.ink, theme.paper, 0.15);
  const bars = series.filter(({ shape }) => shape === 'bar');
  const lines = pointed ? [] : series.filter(({ shape }) => shape === 'line');

  const valuesOn = (side: Series['side']): number[] => {
    const own = series.filter((one) => one.side === side);
    if (pointed) {
      return own.flatMap(({ points }) => points.map(({ y }) => y));
    }
    if (!stacked) {
      return own.flatMap(({ values }) => values);
    }
    return categories.flatMap((_, i) => {
      const all = own.map(({ values }) => values[i] ?? 0);
      const sum = (part: number[]) => part.reduce((total, value) => total + value, 0);
      return [sum(all.filter((v) => v > 0)), sum(all.filter((v) => v < 0))];
    });
  };
  const fromZero = (side: Series['side']) =>
    kind === 'area' || bars.some((one) => one.side === side);
  const scales = {
    left: scaleOf(chart.left, valuesOn('left'), fromZero('left')),
    right: scaleOf(chart.right, valuesOn('right'), fromZero('right')),
  };
  const hasRight = series.some(({ side }) => side === 'right');
  const across = pointed
    ? scaleOf(
        chart.x,
        series.flatMap(({ points }) => points.map(({ x }) => x)),
        false
      )
    : undefined;

  const tickText = (scale: Scale) => scale.ticks.map((tick) => small(write(tick)));
  const leftTicks = tickText(scales.left);
  const rightTicks = tickText(scales.right);
  const name = (axis: Axis) =>
    axis.name ? layText(axis.name, { size: 13, limit: 300 }) : undefined;
  const names = { x: name(chart.x), left: name(chart.left), right: name(chart.right) };
  const nameRoom = (block: TextBlock | undefined) => (block ? block.height + 8 : 0);

  // The room each category gets decides how large the plot is.
  const count = Math.max(1, categories.length);
  const beside = stacked ? 1 : Math.max(1, bars.length);
  const need = count * Math.max(beside * (horizontal ? 20 : 22) + 14, 34);
  const plotWidth = horizontal || pointed ? PLOT_WIDTH : Math.max(PLOT_WIDTH, need);
  const plotHeight = horizontal ? Math.max(PLOT_HEIGHT * 0.6, need) : PLOT_HEIGHT;

  const labels = pointed
    ? tickText(across!)
    : categories.map((text) =>
        small(text, horizontal ? LONGEST : Math.max(40, plotWidth / count - 10))
      );
  // Names that do not fit side by side lie slanted.
  const slanted =
    !horizontal &&
    !pointed &&
    (widest(labels) > plotWidth / count - 6 || labels.some(({ lines: { length } }) => length > 3));
  const slantedLabels = slanted ? categories.map((text) => small(text, LONGEST)) : [];

  const bottomLabels = horizontal ? leftTicks : labels;
  const bottomRoom = slanted
    ? widest(slantedLabels) * Math.sin(SLANT) + highest(slantedLabels) + 8
    : highest(bottomLabels) + 10;
  // The first slanted name reaches out to the left.
  const reach = slanted
    ? Math.max(
        0,
        ...slantedLabels.map(
          ({ width }, i) => width * Math.cos(SLANT) - ((i + 0.5) * plotWidth) / count
        )
      )
    : 0;
  const upName = horizontal ? names.x : names.left;
  const downName = horizontal ? names.left : names.x;
  const topRoom = horizontal && hasRight ? highest(rightTicks) + 8 + nameRoom(names.right) : 0;
  const left = Math.max(
    EDGE + nameRoom(upName) + widest(horizontal ? labels : leftTicks) + 10,
    EDGE + reach,
    (horizontal ? leftTicks : labels)[0]?.width / 2 + 4 || 0
  );
  const plot: Box = { left, right: left + plotWidth, top: top + topRoom + 8, bottom: 0 };
  plot.bottom = plot.top + plotHeight;
  const lastTick = (horizontal ? leftTicks : pointed ? labels : []).at(-1);
  const width =
    plot.right +
    Math.max(
      EDGE,
      !horizontal && hasRight ? widest(rightTicks) + 10 + nameRoom(names.right) + EDGE : 0,
      lastTick ? lastTick.width / 2 + 6 : 0
    );

  /** Where a value stands. `t` runs along the categories from 0 to 1. */
  const at = (t: number, value: number, scale: Scale): Point =>
    horizontal
      ? [plot.left + share(scale, value) * plotWidth, plot.top + t * plotHeight]
      : [plot.left + t * plotWidth, plot.bottom - share(scale, value) * plotHeight];

  const parts: string[] = [];
  for (const [i, tick] of scales.left.ticks.entries()) {
    const from = at(0, tick, scales.left);
    parts.push(line(from, at(1, tick, scales.left), grid));
    const block = leftTicks[i];
    parts.push(
      horizontal
        ? drawText(block, from[0], plot.bottom + 6, theme.text)
        : drawText(block, plot.left - 8, from[1] - block.height / 2, theme.text, { anchor: 'end' })
    );
  }
  if (hasRight) {
    for (const [i, tick] of scales.right.ticks.entries()) {
      const [x, y] = at(1, tick, scales.right);
      const block = rightTicks[i];
      parts.push(
        horizontal
          ? drawText(block, x, plot.top - block.height - 4, theme.text)
          : drawText(block, plot.right + 8, y - block.height / 2, theme.text, { anchor: 'start' })
      );
    }
  }
  if (across) {
    for (const [i, tick] of across.ticks.entries()) {
      const x = plot.left + share(across, tick) * plotWidth;
      parts.push(
        line([x, plot.top], [x, plot.bottom], grid),
        drawText(labels[i], x, plot.bottom + 6, theme.text)
      );
    }
  } else {
    for (const i of categories.keys()) {
      const middle = (i + 0.5) / count;
      if (horizontal) {
        const block = labels[i];
        const y = plot.top + middle * plotHeight - block.height / 2;
        parts.push(drawText(block, plot.left - 8, y, theme.text, { anchor: 'end' }));
      } else if (slanted) {
        const x = plot.left + middle * plotWidth + 4;
        parts.push(turned(slantedLabels[i], x, plot.bottom + 12, -40, theme.text));
      } else {
        const x = plot.left + middle * plotWidth;
        parts.push(drawText(labels[i], x, plot.bottom + 6, theme.text));
      }
    }
  }

  const notes: string[] = [];
  const note = (value: number, [x, y]: Point, inside?: string) => {
    const block = small(write(value));
    notes.push(
      drawText(block, x, y - block.height / 2, inside ? words(inside) : theme.text, {
        halo: inside ? undefined : theme.paper,
      })
    );
    return block;
  };
  /** Next to the end of a bar or point, on the side the value grows to. */
  const noteAt = (value: number, [x, y]: Point, distance: number) => {
    const { width: long } = small(write(value));
    const sign = value < 0 ? -1 : 1;
    note(
      value,
      horizontal ? [x + sign * (long / 2 + distance), y] : [x, y - sign * (distance + 7)]
    );
  };

  const slot = 1 / count;
  const length = horizontal ? plotHeight : plotWidth;
  const thick = Math.min(WIDEST_BAR / length, (slot * 0.76) / beside);
  const ends: Record<'up' | 'down', number[]> = { up: [], down: [] };
  for (const [s, one] of bars.entries()) {
    const scale = scales[one.side];
    const drawn = one.values.slice(0, count).map((value, i) => {
      const stack = value < 0 ? ends.down : ends.up;
      const start = stacked ? (stack[i] ?? 0) : 0;
      if (stacked) {
        stack[i] = start + value;
      }
      const first = (i + 0.5) * slot - (thick * beside) / 2 + (stacked ? 0 : s * thick);
      const a = at(first, start, scale);
      const b = at(first + thick, start + value, scale);
      if (chart.showValues) {
        const end = at(first + thick / 2, start + value, scale);
        const room = Math.abs(horizontal ? a[0] - b[0] : a[1] - b[1]);
        if (!stacked && lines.length === 0) {
          noteAt(value, end, 5);
        } else if (room > (horizontal ? small(write(value)).width + 6 : 16)) {
          note(value, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], one.fill);
        }
      }
      return value === 0 ? '' : rect(a, b, one.fill, theme.ink);
    });
    parts.push(group(one, drawn.join('')));
  }
  for (const one of lines) {
    const scale = scales[one.side];
    const points = one.values
      .slice(0, count)
      .map((value, i): Point => at((i + 0.5) * slot, value, scale));
    if (points.length === 0) {
      continue;
    }
    const zero = Math.min(scale.max, Math.max(scale.min, 0));
    const foot = [at((points.length - 0.5) * slot, zero, scale), at(0.5 * slot, zero, scale)];
    const under =
      kind === 'area'
        ? `<path d="${path([...points, ...foot])}z" fill="${one.fill}" fill-opacity="0.28"/>`
        : '';
    parts.push(
      group(
        one,
        `${under}<path d="${path(points)}" fill="none" stroke="${one.fill}" stroke-width="2" stroke-linejoin="round"/>${points.map((p) => dot(p, 3.5, one.fill, theme.paper)).join('')}`
      )
    );
    if (chart.showValues) {
      points.forEach((p, i) => noteAt(one.values[i], p, 6));
    }
  }
  if (across) {
    const largest = Math.max(1e-9, ...series.flatMap(({ points }) => points.map(({ r }) => r)));
    // Small bubbles stand in front of large ones.
    const all = series
      .flatMap((one) => one.points.map((p) => ({ one, p })))
      .sort((a, b) => b.p.r - a.p.r);
    for (const { one, p } of all) {
      const place: Point = [plot.left + share(across, p.x) * plotWidth, at(0, p.y, scales.left)[1]];
      const bubble = kind === 'bubble';
      const r = bubble ? 5 + (Math.max(0, p.r) / largest) * 23 : 5;
      parts.push(group(one, dot(place, r, one.fill, theme.ink, bubble ? 0.75 : 1)));
      if (chart.showValues) {
        note(
          bubble ? p.r : p.y,
          bubble ? place : [place[0], place[1] - 14],
          bubble && r > 12 ? one.fill : undefined
        );
      }
    }
  }

  // Bars grow from zero, so zero gets the strong line when there are values below it.
  const zero = Math.min(scales.left.max, Math.max(scales.left.min, 0));
  const base = pointed || bars.length === 0 ? scales.left.min : zero;
  parts.push(
    line(at(0, base, scales.left), at(1, base, scales.left), theme.ink),
    horizontal
      ? line([plot.left, plot.bottom], [plot.right, plot.bottom], theme.ink)
      : line([plot.left, plot.top], [plot.left, plot.bottom], theme.ink)
  );
  if (hasRight) {
    parts.push(
      horizontal
        ? line([plot.left, plot.top], [plot.right, plot.top], theme.ink)
        : line([plot.right, plot.top], [plot.right, plot.bottom], theme.ink)
    );
  }
  // A click goes through the numbers to the shape below them.
  parts.push(`<g pointer-events="none">${notes.join('')}</g>`);

  const middle = (plot.left + plot.right) / 2;
  const center = (plot.top + plot.bottom) / 2;
  if (upName) {
    parts.push(turned(upName, EDGE + upName.height / 2, center, -90, theme.text));
  }
  if (downName) {
    parts.push(drawText(downName, middle, plot.bottom + bottomRoom, theme.text));
  }
  if (hasRight && names.right) {
    parts.push(
      horizontal
        ? drawText(names.right, middle, top, theme.text)
        : turned(names.right, width - EDGE - names.right.height / 2, center, -90, theme.text)
    );
  }
  const legend = legendOf(
    series.map(({ name: text, fill }) => ({ text, fill })),
    plotWidth,
    theme
  );
  const legendTop = plot.bottom + bottomRoom + nameRoom(downName) + 8;
  parts.push(legend.draw(middle - legend.width / 2, legendTop));
  return { body: parts.join(''), width, height: legendTop + legend.height + 10 };
};

const RADIUS = 150;

const polar = (cx: number, cy: number, radius: number, angle: number): Point => [
  cx + Math.cos(angle) * radius,
  cy + Math.sin(angle) * radius,
];

/** A part of a ring. A whole ring is two halves, because an arc cannot end where it starts. */
const wedge = (
  cx: number,
  cy: number,
  inner: number,
  outer: number,
  from: number,
  to: number
): string => {
  const p = (radius: number, angle: number) => polar(cx, cy, radius, angle).map(round).join(' ');
  const middle = (from + to) / 2;
  const arc = (radius: number, a: number, b: number, sweep: 0 | 1) =>
    `A${round(radius)} ${round(radius)} 0 0 ${sweep} ${p(radius, (a + b) / 2)}A${round(radius)} ${round(radius)} 0 0 ${sweep} ${p(radius, b)}`;
  if (to - from > Math.PI * 2 - 1e-6) {
    const whole = (radius: number) =>
      `M${p(radius, from)}A${round(radius)} ${round(radius)} 0 0 1 ${p(radius, middle)}A${round(radius)} ${round(radius)} 0 0 1 ${p(radius, from)}z`;
    return whole(outer) + (inner > 0 ? whole(inner) : '');
  }
  const back =
    inner > 0 ? `L${p(inner, to)}${arc(inner, to, from, 0)}` : `L${round(cx)} ${round(cy)}`;
  return `M${p(outer, from)}${arc(outer, from, to, 1)}${back}z`;
};

/** Pie, doughnut and polar area: the parts around a middle, with their names at the right. */
const drawSlices = (chart: Chart, series: Colored[], top: number, theme: Theme): Content => {
  const { kind, showPercent, showValues } = chart;
  const grid = blend(theme.ink, theme.paper, 0.15);
  const values = series.map(({ values: [value] }) => value);
  const total = values.reduce((sum, value) => sum + value, 0);
  const isPolar = kind === 'polar';
  const scale = isPolar ? scaleOf({ range: chart.left.range }, values, true) : undefined;
  const inner = kind === 'doughnut' ? RADIUS * 0.56 : 0;
  const cx = EDGE + RADIUS + 10;
  const cy = top + RADIUS + 10;
  const parts: string[] = [];
  if (scale) {
    for (const tick of scale.ticks.filter((one) => one > scale.min)) {
      parts.push(dot([cx, cy], share(scale, tick) * RADIUS, 'none', grid));
    }
  } else if (total === 0) {
    parts.push(dot([cx, cy], RADIUS, 'none', grid));
  }
  let angle = -Math.PI / 2;
  const notes: string[] = [];
  for (const [i, one] of series.entries()) {
    const value = values[i];
    const sweep = isPolar
      ? (Math.PI * 2) / series.length
      : total
        ? (value / total) * Math.PI * 2
        : 0;
    const outer = scale ? share(scale, value) * RADIUS : RADIUS;
    if (sweep > 0 && outer > 0) {
      const alone = sweep > Math.PI * 2 - 1e-6;
      parts.push(
        group(
          one,
          `<path d="${wedge(cx, cy, inner, outer, angle, angle + sweep)}" fill="${one.fill}" fill-rule="evenodd" stroke="${alone ? 'none' : theme.paper}" stroke-width="1.5"/>`
        )
      );
      const text = showPercent
        ? `${write(Math.round((value / total) * 1000) / 10)}%`
        : write(value);
      const block = small(text);
      const away = alone && !inner ? 0 : inner ? (inner + outer) / 2 : outer * 0.65;
      const [x, y] = polar(cx, cy, away, angle + sweep / 2);
      const wide = alone ? RADIUS : 2 * away * Math.sin(Math.min(sweep, Math.PI) / 2);
      // A number stands in its part only where it fits.
      if (
        wide > Math.min(block.width, 26) + 4 &&
        (outer - inner > block.width || wide > block.width + 8) &&
        outer > 26
      ) {
        notes.push(drawText(block, x, y - block.height / 2, words(one.fill)));
      } else if (sweep > 0.06) {
        const [ox, oy] = polar(cx, cy, outer + 6, angle + sweep / 2);
        const side = Math.cos(angle + sweep / 2);
        const anchor = Math.abs(side) < 0.3 ? 'middle' : side > 0 ? 'start' : 'end';
        const up = Math.sin(angle + sweep / 2);
        notes.push(drawText(block, ox, oy - block.height / 2 + up * 7, theme.text, { anchor }));
      }
    }
    angle += sweep;
  }
  // A click goes through the numbers to the shape below them.
  parts.push(`<g pointer-events="none">${notes.join('')}</g>`);
  const legends = series.map(({ name, fill }, i) => {
    const text = showPercent && showValues ? `${name}: ${write(values[i])}` : name;
    return legendOf([{ text, fill }], 260, theme);
  });
  const tall = legends.reduce((sum, { height }) => sum + height + 2, 0);
  const middle = Math.max(cy, top + tall / 2);
  let y = middle - tall / 2;
  const x = cx + RADIUS + 44;
  for (const legend of legends) {
    parts.push(legend.draw(x, y));
    y += legend.height + 2;
  }
  return {
    body: parts.join(''),
    width: x + Math.max(0, ...legends.map(({ width }) => width)) + EDGE,
    height: Math.max(cy + RADIUS + 26, middle + tall / 2 + EDGE),
  };
};

const drawRadar = (chart: Chart, series: Colored[], top: number, theme: Theme): Content => {
  const { categories, left: axis, roundGrid } = chart;
  const grid = blend(theme.ink, theme.paper, 0.2);
  const scale = scaleOf(
    axis,
    series.flatMap(({ values }) => values),
    true
  );
  const labels = categories.map((text) => layText(text, { size: 13, limit: 150 }));
  const angleOf = (i: number) => (i / categories.length) * Math.PI * 2 - Math.PI / 2;
  const room = widest(labels) + 20;
  const width = Math.max(420, 2 * (RADIUS + room + EDGE));
  const cx = width / 2;
  const cy = top + highest(labels) + RADIUS + 14;
  const shape = (at: (i: number) => number) =>
    path(categories.map((_, i) => polar(cx, cy, share(scale, at(i)) * RADIUS, angleOf(i))));
  const parts: string[] = [];
  for (const tick of scale.ticks.filter((one) => one > scale.min)) {
    parts.push(
      roundGrid
        ? dot([cx, cy], share(scale, tick) * RADIUS, 'none', grid)
        : `<path d="${shape(() => tick)}z" fill="none" stroke="${grid}"/>`
    );
  }
  for (const [i, block] of labels.entries()) {
    const angle = angleOf(i);
    const [x, y] = polar(cx, cy, RADIUS + 10, angle);
    const side = Math.cos(angle);
    const anchor = Math.abs(side) < 0.2 ? 'middle' : side > 0 ? 'start' : 'end';
    parts.push(
      line([cx, cy], polar(cx, cy, RADIUS, angle), grid),
      drawText(block, x, y - block.height / 2 + (Math.sin(angle) * block.height) / 2, theme.text, {
        anchor,
      })
    );
  }
  for (const one of series) {
    const points = categories.map((_, i) =>
      polar(cx, cy, share(scale, one.values[i] ?? scale.min) * RADIUS, angleOf(i))
    );
    parts.push(
      group(
        one,
        `<path d="${path(points)}z" fill="${one.fill}" fill-opacity="0.18" stroke="${one.fill}" stroke-width="2" stroke-linejoin="round"/>${points.map((p) => dot(p, 3, one.fill, theme.paper)).join('')}`
      )
    );
  }
  for (const [i, tick] of scale.ticks.entries()) {
    const block = layText(write(tick), { size: 10 });
    const y = cy - share(scale, tick) * RADIUS - block.height / 2;
    if (i > 0 || scale.min !== 0) {
      parts.push(drawText(block, cx - 5, y, theme.text, { anchor: 'end', halo: theme.paper }));
    }
  }
  if (chart.showValues) {
    for (const one of series) {
      for (const [i, value] of one.values.entries()) {
        const block = small(write(value));
        const [x, y] = polar(cx, cy, share(scale, value) * RADIUS + 12, angleOf(i) + 0.08);
        parts.push(drawText(block, x, y - block.height / 2, theme.text, { halo: theme.paper }));
      }
    }
  }
  const legend = legendOf(
    series.map(({ name: text, fill }) => ({ text, fill })),
    width - EDGE * 2,
    theme
  );
  const legendTop = cy + RADIUS + highest(labels) + 26;
  parts.push(legend.draw(cx - legend.width / 2, legendTop));
  return { body: parts.join(''), width, height: legendTop + legend.height + 10 };
};

export const drawChart = (chart: Chart, frame: Frame, theme: Theme): Content => {
  const series = chart.series.map((one, i) => ({
    ...one,
    fill: one.color ?? seriesColor(theme, i),
  }));
  const title = frame.title
    ? layText(frame.title, { size: 16, bold: true, limit: 560 })
    : undefined;
  const top = title ? title.height + 28 : 14;
  const draw = isSliced(chart.kind) ? drawSlices : chart.kind === 'radar' ? drawRadar : drawPlot;
  const content = draw(chart, series, top, theme);
  if (!title) {
    return content;
  }
  const width = Math.max(content.width, title.width + EDGE * 2);
  const shift = round((width - content.width) / 2);
  return {
    body: `${drawText(title, width / 2, 14, theme.text)}<g transform="translate(${shift} 0)">${content.body}</g>`,
    width,
    height: content.height,
  };
};
