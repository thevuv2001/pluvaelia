/* cspell:disable */
import { LARGEST, readAmount } from '../core/amount.js';
import { dictionary } from '../core/dictionary.js';
import { readColor } from '../core/colors.js';
import { defineDiagram } from '../core/diagram.js';
import type { Problems, SourceLine } from '../core/source.js';
import { drawChart } from '../render/chart.js';

export type ChartKind =
  | 'bar'
  | 'line'
  | 'area'
  | 'mixed'
  | 'pie'
  | 'doughnut'
  | 'polar'
  | 'radar'
  | 'scatter'
  | 'bubble';

export interface Range {
  min: number;
  max: number;
  step?: number;
}

export interface Axis {
  name?: string;
  range?: Range;
}

export interface Series {
  name: string;
  color?: string;
  /** Numbers, one for each category. Points use `points`. */
  values: number[];
  points: { x: number; y: number; r: number }[];
  shape: 'bar' | 'line';
  /** Which value axis it belongs to. */
  side: 'left' | 'right';
  line: SourceLine;
}

export interface Chart {
  kind: ChartKind;
  horizontal: boolean;
  stacked: boolean;
  categories: string[];
  x: Axis;
  left: Axis;
  right: Axis;
  series: Series[];
  showValues: boolean;
  showPercent: boolean;
  roundGrid: boolean;
}

const KINDS = dictionary<ChartKind>({
  bar: 'bar',
  line: 'line',
  area: 'area',
  mixed: 'mixed',
  pie: 'pie',
  doughnut: 'doughnut',
  donut: 'doughnut',
  polar: 'polar',
  'polar area': 'polar',
  radar: 'radar',
  scatter: 'scatter',
  bubble: 'bubble',
});
const NAMES =
  'bar, horizontal bar, stacked bar, line, area, mixed, pie, doughnut, polar area, radar, scatter, bubble';

export const isSliced = (kind: ChartKind) => ['pie', 'doughnut', 'polar'].includes(kind);
export const isPointed = (kind: ChartKind) => kind === 'scatter' || kind === 'bubble';
const hasSides = (kind: ChartKind) => ['bar', 'line', 'area', 'mixed'].includes(kind);

const NUMBER = String.raw`[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?`;
const number = new RegExp(`^${NUMBER}$`, 'i');
const point = new RegExp(
  String.raw`^\(\s*(${NUMBER})\s*,\s*(${NUMBER})\s*(?:,\s*(${NUMBER})\s*)?\)$`,
  'i'
);
const span = new RegExp(`^(${NUMBER})\\s+to\\s+(${NUMBER})(?:\\s+step\\s+(${NUMBER}))?$`, 'i');

/** Cuts at the commas that are outside quotes and brackets. */
const listOf = (text: string): string[] =>
  (text.match(/(?:"[^"]*"|\([^)]*\)|[^,])+/g) ?? []).map((part) =>
    part.trim().replace(/^(["'])(.*)\1$/, '$2')
  );

class ChartReader {
  readonly chart: Chart = {
    kind: 'bar',
    horizontal: false,
    stacked: false,
    categories: [],
    x: {},
    left: {},
    right: {},
    series: [],
    showValues: false,
    showPercent: false,
    roundGrid: false,
  };
  private categoryLine?: SourceLine;

  constructor(
    options: string,
    private readonly problems: Problems,
    private readonly opening: SourceLine
  ) {
    const { chart } = this;
    const name = options
      .toLowerCase()
      .replace(/[\s_-]+/g, ' ')
      .replace(/horizontal ?/, () => ((chart.horizontal = true), ''))
      .replace(/stacked ?/, () => ((chart.stacked = true), ''))
      .trim();
    // `polarArea` was allowed before.
    const kind = KINDS[name.replace(/^polar ?area$/, 'polar')];
    if (!kind) {
      problems.add(opening, `The word after chart is the kind of chart: ${NAMES}.`);
      return;
    }
    chart.kind = kind;
    if ((chart.horizontal && !hasSides(kind)) || (chart.stacked && kind !== 'bar')) {
      problems.add(
        opening,
        'Only bar, line, area and mixed can be horizontal, and only bar can be stacked.'
      );
      chart.horizontal &&= hasSides(kind);
      chart.stacked = false;
    }
  }

  /** `x "Name": …`: categories, or a range where the chart has points. */
  across(name: string | undefined, rest: string | undefined, line: SourceLine): void {
    const { chart } = this;
    if (isSliced(chart.kind)) {
      this.problems.add(
        line,
        'This kind of chart has no x line. Write each part on its own line: "Name": 40.'
      );
      return;
    }
    chart.x.name = name ?? chart.x.name;
    if (rest === undefined) {
      return;
    }
    if (isPointed(chart.kind)) {
      chart.x.range = this.range(rest, line);
      return;
    }
    chart.categories = listOf(rest);
    this.categoryLine = line;
  }

  up(
    side: 'left' | 'right',
    name: string | undefined,
    rest: string | undefined,
    line: SourceLine
  ): void {
    const { chart } = this;
    if (chart.kind === 'pie' || chart.kind === 'doughnut') {
      this.problems.add(line, 'A pie or doughnut has no y axis.');
      return;
    }
    if (side === 'right' && !hasSides(chart.kind)) {
      this.problems.add(line, 'This kind of chart has only one y axis.');
      return;
    }
    const axis = chart[side];
    axis.name = name ?? axis.name;
    if (rest !== undefined) {
      axis.range = this.range(rest, line);
    }
  }

  show(words: string, line: SourceLine): void {
    for (const word of words.toLowerCase().split(/[\s,]+/)) {
      if (word === 'values') {
        this.chart.showValues = true;
      } else if (word === 'percent' && ['pie', 'doughnut'].includes(this.chart.kind)) {
        this.chart.showPercent = true;
      } else {
        this.problems.add(line, 'After show comes values, or percent for a pie or doughnut.');
      }
    }
  }

  grid(shape: string): void {
    this.chart.roundGrid = shape.toLowerCase() === 'round';
  }

  series(source: string, line: SourceLine): false | void {
    const { chart } = this;
    const [, words, ending] = /^(.*?)(?:\s+(#\w+))?$/.exec(source)!;
    const parts =
      /^(?:(bar|line)\s+(?:(left|right)\s+)?)?(?:"([^"]*)"|'([^']*)'|([^":]+?))\s*:\s*(\S.*)$/i.exec(
        words
      );
    if (!parts) {
      return false;
    }
    const [, shape, side, quoted, single, bare, list] = parts;
    const color = ending ? readColor(ending) : undefined;
    if (ending && !color) {
      this.problems.add(line, `There is no color ${ending}.`);
    }
    if (shape && chart.kind !== 'mixed') {
      this.problems.add(line, 'Only chart mixed has bar or line before the name of a series.');
    }
    const drawn =
      chart.kind === 'mixed'
        ? shape?.toLowerCase() === 'line'
          ? 'line'
          : 'bar'
        : chart.kind === 'bar'
          ? 'bar'
          : 'line';
    const series: Series = {
      name: quoted ?? single ?? bare,
      color,
      values: [],
      points: [],
      shape: drawn,
      side:
        (side?.toLowerCase() as Series['side'] | undefined) ??
        (chart.kind === 'mixed' && drawn === 'line' ? 'right' : 'left'),
      line,
    };
    for (const part of listOf(list)) {
      if (!this.value(part, series, line)) {
        return;
      }
    }
    if (isSliced(chart.kind) && (series.values.length !== 1 || series.values[0] < 0)) {
      this.problems.add(line, 'Each part has exactly one number, not negative.');
      return;
    }
    chart.series.push(series);
  }

  finish(): Chart {
    const { chart, problems } = this;
    if (chart.series.length === 0 && problems.list.length === 0) {
      problems.add(this.opening, 'The chart has no data yet. Write it as "Name": 42, 55, 48.');
    }
    if (!isSliced(chart.kind) && !isPointed(chart.kind)) {
      this.matchCategories();
    }
    if (chart.kind === 'mixed' && !chart.series.some(({ side }) => side === 'left')) {
      // One axis is enough, and it stands where people look for it.
      for (const series of chart.series) {
        series.side = 'left';
      }
      chart.left = { ...chart.right, ...chart.left };
    }
    this.checkRanges();
    return chart;
  }

  private range(source: string, line: SourceLine): Range | undefined {
    const [, from, to, step] = span.exec(source) ?? [];
    const range = { min: Number(from), max: Number(to), step: step ? Number(step) : undefined };
    const { min, max } = range;
    if (from === undefined || !(max - min > 0 && max - min <= LARGEST)) {
      this.problems.add(
        line,
        'The range of an axis goes from a small number to a larger one, as in 0 to 100.'
      );
      return undefined;
    }
    if (range.step !== undefined && (range.step <= 0 || (max - min) / range.step > 50)) {
      this.problems.add(line, 'The step of the axis is too small.');
      range.step = undefined;
    }
    return range;
  }

  private value(source: string, series: Series, line: SourceLine): boolean {
    const { kind } = this.chart;
    if (isPointed(kind)) {
      const [, x, y, r] = point.exec(source) ?? [];
      if (x === undefined || (kind === 'bubble') !== (r !== undefined)) {
        const shape = kind === 'bubble' ? '(x, y, r)' : '(x, y)';
        this.problems.add(line, `"${source}" must look like ${shape}.`);
        return false;
      }
      if ([x, y, r ?? '0'].some((part) => Number.isNaN(readAmount(part)))) {
        this.problems.add(line, `${source} is too large to draw.`);
        return false;
      }
      series.points.push({ x: Number(x), y: Number(y), r: Number(r ?? 0) });
      return true;
    }
    if (number.test(source) && Number.isNaN(readAmount(source))) {
      this.problems.add(line, `${source} is too large to draw.`);
      return false;
    }
    if (!number.test(source)) {
      this.problems.add(
        line,
        `"${source}" is not a number. Write numbers only, without units or thousands separators.`
      );
      return false;
    }
    series.values.push(Number(source));
    return true;
  }

  private matchCategories(): void {
    const { chart, problems } = this;
    if (chart.categories.length === 0) {
      const count = Math.max(0, ...chart.series.map(({ values }) => values.length));
      chart.categories = Array.from({ length: count }, (_, i) => String(i + 1));
    }
    const count = chart.categories.length;
    for (const { name, values, line } of chart.series) {
      if (values.length !== count) {
        problems.add(
          line,
          `"${name}" has ${values.length} numbers, but the chart has ${count} categories.`
        );
      }
    }
    if (chart.kind === 'radar' && count < 3 && chart.series.length > 0) {
      problems.add(this.categoryLine ?? this.opening, 'A radar chart needs at least three axes.');
    }
  }

  /** A value outside a range that the author set would be drawn wrong without a word. */
  private checkRanges(): void {
    const { chart } = this;
    const check = (axis: Axis, value: number, line: SourceLine) => {
      const { range } = axis;
      if (range && (value < range.min || value > range.max)) {
        this.problems.add(
          line,
          `${value} is outside the range ${range.min} to ${range.max} of the axis.`
        );
        axis.range = undefined;
      }
    };
    const highs: number[] = [];
    const lows: number[] = [];
    for (const { values, points, side, line, shape } of chart.series) {
      for (const [i, value] of values.entries()) {
        const sums = value < 0 ? lows : highs;
        sums[i] = (sums[i] ?? 0) + value;
        check(chart[side], chart.stacked && shape === 'bar' ? sums[i] : value, line);
      }
      for (const { x, y } of points) {
        check(chart.x, x, line);
        check(chart.left, y, line);
      }
    }
  }
}

defineDiagram<ChartReader>({
  id: 'chart',
  keywords: ['chart'],
  begin: (options, problems, line) => new ChartReader(options, problems, line),
  rules: [
    {
      pattern: 'x|labels|axis : <rest:text>',
      run: (c, { rest }, line) => c.across(undefined, rest, line),
    },
    {
      pattern: 'x <name:quoted> [: <rest:text>]',
      run: (c, { name, rest }, line) => c.across(name, rest, line),
    },
    {
      pattern: 'y [<side:side>] : <rest:text>',
      run: (c, { side, rest }, line) =>
        c.up(side?.toLowerCase() === 'right' ? 'right' : 'left', undefined, rest, line),
    },
    {
      pattern: 'y [<side:side>] <name:quoted> [: <rest:text>]',
      run: (c, { side, name, rest }, line) =>
        c.up(side?.toLowerCase() === 'right' ? 'right' : 'left', name, rest, line),
    },
    {
      pattern: 'show <words:text>',
      run: (c, { words }, line) => (words!.includes(':') ? false : c.show(words!, line)),
    },
    { pattern: 'grid round|straight', run: (c, _, line) => c.grid(line.text.split(/\s+/)[1]) },
    { pattern: '<source:text>', run: (c, _, line) => c.series(line.text, line) },
  ],
  explain: () => 'A series is written as "Name": 42, 55, 48.',
  draw: (reader, frame, theme) => drawChart(reader.finish(), frame, theme),
});
