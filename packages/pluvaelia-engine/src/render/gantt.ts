/* cspell:disable */
import { blend } from '../core/colors.js';
import type { Frame } from '../core/frame.js';
import { DAY, writeDate } from '../core/time.js';
import { dayOf, weekdayOf } from '../core/workDays.js';
import type { ColumnKey, Gantt, Scale, Task } from '../diagrams/schedule.js';
import { linkBars } from '../layout/barLinks.js';
import type { Area } from './draw.js';
import { arrowHead, line, mark, page, rect, shape } from './draw.js';
import { seriesColor } from './series.js';
import type { Content } from './svg.js';
import type { TextBlock } from './text.js';
import { drawText, layText } from './text.js';
import type { Theme } from './theme.js';
import { textOn } from './theme.js';

const ROW = 30;
const URGENT = '#dc2626';
const ARROW_ROOM = 16;
const MOST_STEPS = 5000;

const titleOf = (key: ColumnKey): string =>
  ({
    task: 'Task',
    start: 'Start',
    end: 'End',
    days: 'Days',
    who: 'Who',
    done: 'Done',
  })[key];

const small = (text: string, bold = false, limit = 230) =>
  layText(text, { size: 12.5, bold, limit });

type Unit = Scale | 'hour';

const LENGTH: Record<Unit, number> = {
  hour: DAY / 24,
  day: DAY,
  week: 7 * DAY,
  month: 30 * DAY,
  quarter: 91 * DAY,
  year: 365 * DAY,
};
/** The least width of a step. */
const LEAST: Record<Unit, number> = {
  hour: 26,
  day: 24,
  week: 44,
  month: 46,
  quarter: 54,
  year: 60,
};
const UPPER: Partial<Record<Unit, Unit>> = {
  hour: 'day',
  day: 'month',
  week: 'month',
  month: 'year',
  quarter: 'year',
};
const DAY_NAMES = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const startOf = (time: number, unit: Unit, weekStart = 1): number => {
  const date = new Date(time);
  switch (unit) {
    case 'hour':
      return Math.floor(time / LENGTH.hour) * LENGTH.hour;
    case 'day':
      return dayOf(time);
    case 'week':
      return dayOf(time) - ((weekdayOf(time) - weekStart + 7) % 7) * DAY;
    case 'month':
      return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
    case 'quarter':
      return Date.UTC(date.getUTCFullYear(), Math.floor(date.getUTCMonth() / 3) * 3, 1);
    default:
      return Date.UTC(date.getUTCFullYear(), 0, 1);
  }
};

/** The steps of a unit from one moment to another. The first and the last may be cut. */
const stepsOf = (from: number, to: number, unit: Unit, weekStart: number): [number, number][] => {
  const found: [number, number][] = [];
  // A little over the longest month, quarter or year always lands in the next one.
  const over = unit === 'month' || unit === 'quarter' || unit === 'year' ? 2 * DAY : 0;
  for (let at = startOf(from, unit, weekStart); at < to; ) {
    const next = startOf(at + LENGTH[unit] + over, unit, weekStart);
    found.push([Math.max(at, from), Math.min(next, to)]);
    at = next;
  }
  return found;
};

/** The number of a week in its year. The first week is the one with at least four days in it. */
const weekOf = (time: number, weekStart: number): number => {
  const start = startOf(time, 'week', weekStart);
  const year = new Date(start + 3 * DAY).getUTCFullYear();
  return 1 + Math.round((start - startOf(Date.UTC(year, 0, 4), 'week', weekStart)) / (7 * DAY));
};

/** Puts words of one line into as few rows as they need, without one over another. */
const stackLabels = (labels: { from: number; to: number }[]): number[] => {
  const ends: number[] = [];
  const rows: number[] = [];
  for (const [i, { from, to }] of [...labels.entries()].sort((a, b) => a[1].from - b[1].from)) {
    const free = ends.findIndex((end) => end + 6 <= from);
    const row = free < 0 ? ends.length : free;
    ends[row] = to;
    rows[i] = row;
  }
  return rows;
};

/** Tasks as bars below a calendar, with a table of their data beside them. */
export const drawGantt = (gantt: Gantt, frame: Frame, theme: Theme): Content => {
  const { tasks, sections, marks, weekStart, shown } = gantt;
  if (tasks.length === 0) {
    return page('', { x: 0, y: 0, width: 40, height: 20 }, frame, theme);
  }
  const span =
    Math.max(...tasks.map(({ end }) => end)) - Math.min(...tasks.map(({ start }) => start));
  const isShort = span < 3 * DAY;
  const all = [
    ...tasks.map(({ start, end }): [number, number] => [start, end]),
    // A list of holidays may reach far beyond the plan.
    ...marks.filter(({ isOff }) => !isOff).map(({ from, to }): [number, number] => [from, to]),
    ...gantt.lines.flatMap(({ at }): [number, number][] => (at === undefined ? [] : [[at, at]])),
  ];
  const edge = isShort ? 'hour' : 'day';
  let from = shown?.from ?? startOf(Math.min(...all.map(([start]) => start)), edge);
  const last = Math.max(
    ...all.map(([start, end]) => Math.max(end, start + (isShort ? DAY / 24 : DAY)))
  );
  const to = shown?.to ?? startOf(last - 1, edge) + (isShort ? DAY / 24 : DAY);
  const days = (to - from) / DAY;
  const units: Unit[] = ['hour', 'day', 'week', 'month', 'quarter', 'year'];
  const wanted: Unit =
    gantt.calendar ??
    (isShort
      ? 'hour'
      : days <= 45
        ? 'day'
        : days <= 200
          ? 'week'
          : days <= 1100
            ? 'month'
            : days <= 3650
              ? 'quarter'
              : 'year');
  // A calendar of thousands of steps is wider than any screen, so the next coarser one is taken.
  const unit =
    units.slice(units.indexOf(wanted)).find((one) => (to - from) / LENGTH[one] <= MOST_STEPS) ??
    'year';
  const least = LEAST[unit];
  const size = LENGTH[unit];
  const width =
    gantt.zoom *
    Math.max(
      420,
      Math.min(860, ((to - from) / size) * least),
      ((to - from) / size) * (unit === 'day' ? 22 : least)
    );
  if (gantt.waits.length > 0 && !shown) {
    // An arrow comes from the left, so the calendar begins early enough to leave it room.
    const step = isShort ? DAY / 24 : DAY;
    const room = Math.ceil((ARROW_ROOM * (to - from)) / width / step) * step;
    const first = Math.min(...gantt.waits.map((wait) => wait.to.start));
    from = Math.min(from, startOf(first - room, edge));
  }
  const format = gantt.format ?? 'MMM D';

  const columns =
    gantt.columns.length > 0 ? gantt.columns : [{ key: 'task' as ColumnKey, title: '' }];
  const hasTitles = gantt.columns.length > 0;
  const cellOf = (task: Task, key: ColumnKey): string => {
    switch (key) {
      case 'task':
        return task.state === 'cancelled' ? `<s>${task.text}</s>` : task.text;
      case 'start':
        return writeDate(task.start, isShort ? 'HH:mm' : format);
      case 'end':
        return writeDate(
          task.isMilestone || isShort ? task.end : task.end - 1,
          isShort ? 'HH:mm' : format
        );
      case 'days': {
        let count = 0;
        for (let day = startOf(task.start, 'day'); day < task.end; day += DAY) {
          count += task.isFree(day) ? 0 : 1;
        }
        return String(count);
      }
      case 'who':
        return task.people.join(', ');
      default:
        return task.progress === undefined ? '' : `${Math.round(task.progress * 100)}%`;
    }
  };
  const cells = tasks.map((task) => columns.map(({ key }) => small(cellOf(task, key))));
  const titles = columns.map(({ key, title }) => small(title || titleOf(key), true));
  const names = sections.map(({ text }) => small(text, true, 320));
  const widths = columns.map(
    (_, c) => Math.max(hasTitles ? titles[c].width : 0, ...cells.map((row) => row[c].width)) + 20
  );
  widths[0] += sections.length > 0 ? 10 : 0;
  const least0 =
    Math.max(0, ...names.map((name) => name.width + 16)) -
    widths.reduce((sum, value) => sum + value, 0);
  widths[0] += Math.max(0, least0);
  const left = widths.reduce((sum, value) => sum + value, 0);
  const x = (time: number) =>
    left + ((Math.min(Math.max(time, from), to) - from) / (to - from)) * width;
  const isShown = (start: number, end = start) =>
    start === end ? start >= from && start <= to : end > from && start < to;

  // Names of colored days and of upright lines, above the calendar.
  const lines = gantt.lines.flatMap(({ at, text, color, line: { number } }) =>
    at === undefined ? [] : [{ at, text, color: color ?? theme.ink, line: number }]
  );
  if (gantt.today) {
    const { at, color = URGENT, line: number } = gantt.today;
    lines.push({ at, text: 'Today', color, line: number });
  }
  const upright = lines.filter(({ at }) => isShown(at));
  const days0 = marks.filter((stretch) => isShown(stretch.from, stretch.to));
  const labels = [
    ...days0.map(({ from: start, to: end, text, line: number }) => ({
      at: (x(start) + x(end)) / 2,
      text,
      number,
    })),
    ...upright.map(({ at, text, line: number }) => ({ at: x(at), text, number })),
  ].map(({ at, text, number }) => {
    const words = small(text, true);
    const half = words.width / 2;
    const center = Math.min(Math.max(at, left + half), Math.max(left + half, left + width - half));
    return { words, number, center, from: center - half, to: center + half };
  });
  const labelRows = stackLabels(labels);
  const markHead = labels.length > 0 ? (Math.max(...labelRows) + 1) * 20 : 0;

  // The rows of the calendar, from the widest steps to the narrowest.
  const LINE = 22;
  const firstWeek = startOf(from, 'week', weekStart);
  const weekName = (time: number) => {
    const { from: first } = gantt.weekNumbers ?? {};
    return first === undefined
      ? `W${weekOf(time, weekStart)}`
      : `W${first + Math.round((startOf(time, 'week', weekStart) - firstWeek) / LENGTH.week)}`;
  };
  const upperName = (start: number, upper: Unit) =>
    upper === 'day'
      ? writeDate(start, format)
      : writeDate(start, upper === 'month' ? 'MMM YYYY' : 'YYYY');
  const stepName = (start: number) => {
    switch (unit) {
      case 'hour':
        return writeDate(start, 'HH');
      case 'day':
        return writeDate(start, gantt.format && width / days > 40 ? format : 'D');
      case 'week':
        return gantt.weekNumbers ? weekName(start) : writeDate(start, format);
      case 'month':
        return writeDate(start, 'MMM');
      case 'quarter':
        return `Q${Math.floor(new Date(start).getUTCMonth() / 3) + 1}`;
      default:
        return writeDate(start, 'YYYY');
    }
  };
  const upper = UPPER[unit];
  const heads: { unit: Unit; name: (start: number) => string; isStrong?: boolean }[] = [
    ...(upper
      ? [{ unit: upper, name: (start: number) => upperName(start, upper), isStrong: true }]
      : []),
    ...(gantt.weekNumbers && unit === 'day'
      ? [{ unit: 'week' as const, name: weekName, isStrong: true }]
      : []),
    ...(gantt.hasDayNames && unit === 'day'
      ? [{ unit, name: (start: number) => DAY_NAMES[weekdayOf(start)] }]
      : []),
    { unit, name: stepName },
  ];
  const HEAD = heads.length * LINE;
  const top = markHead + HEAD;
  const parts: string[] = [];
  const back: string[] = [];
  const thin = { stroke: theme.border, width: 0.7 };

  // Rows: a line for every section and every task, and one for each note.
  let y = top;
  const rowOf = new Map<Task, { y: number; height: number }>();
  const rows: string[] = [];
  const notes: Area[] = [];
  let section: number | undefined;
  for (const [t, task] of tasks.entries()) {
    if (task.row) {
      continue;
    }
    if (task.section !== undefined && task.section !== section) {
      section = task.section;
      const { color, line: number } = sections[section];
      const name = names[section];
      back.push(
        rect({ x: 0, y, width: left + width, height: ROW - 4 }, { fill: color ?? theme.soft })
      );
      rows.push(
        mark(
          number,
          drawText(name, 8, y + (ROW - 4 - name.height) / 2, textOn(color, theme), {
            anchor: 'start',
          })
        ),
        line(
          [
            [0, y],
            [left + width, y],
          ],
          thin
        )
      );
      y += ROW - 4;
    }
    const height = Math.max(ROW, ...cells[t].map((cell) => cell.height + 10));
    rowOf.set(task, { y, height });
    rows.push(
      line(
        [
          [0, y],
          [left + width, y],
        ],
        thin
      )
    );
    let at = 0;
    const found = cells[t].map((cell, c) => {
      const isNumber = columns[c].key === 'days' || columns[c].key === 'done';
      const inset = c === 0 && sections.length > 0 ? 18 : 10;
      const drawn = drawText(
        cell,
        isNumber ? at + widths[c] - 10 : at + inset,
        y + (height - cell.height) / 2,
        theme.text,
        {
          anchor: isNumber ? 'end' : 'start',
        }
      );
      at += widths[c];
      return drawn;
    });
    rows.push(mark(task.line, found.join('')));
    y += height;
    for (const owner of tasks.filter((other) => other === task || other.row === task)) {
      if (!owner.note) {
        continue;
      }
      const words = small(owner.note, false, 260);
      const start = Math.min(x(owner.start), left + width - words.width - 20);
      const area = {
        x: Math.max(left + 2, start),
        y: y - 3,
        width: words.width + 16,
        height: words.height + 6,
      };
      rows.push(
        mark(
          owner.line,
          rect(area, { fill: theme.soft, ...thin }) +
            drawText(words, area.x + 8, area.y + 3, theme.text, { anchor: 'start' })
        )
      );
      notes.push(area);
      y += area.height + 5;
    }
  }
  const bottom = y;

  // The calendar.
  for (const [h, head] of heads.entries()) {
    for (const [start, end] of stepsOf(from, to, head.unit, weekStart)) {
      const words = head.name(start);
      const text = head.isStrong ? small(words, true) : layText(words, { size: 11.5 });
      const area = { x: x(start), y: markHead + h * LINE, width: x(end) - x(start), height: LINE };
      const isFree = head.unit === 'day' && !head.isStrong && gantt.isFree(start);
      const fill = head.isStrong ? theme.node : isFree ? theme.soft : theme.paper;
      parts.push(rect(area, { fill, ...thin }));
      if (text.width < area.width - (head.isStrong ? 4 : 0)) {
        parts.push(
          drawText(text, area.x + area.width / 2, area.y + (LINE - text.height) / 2, theme.text)
        );
      }
      if (h === heads.length - 1) {
        back.push(
          line(
            [
              [area.x, top],
              [area.x, bottom],
            ],
            { stroke: theme.border, width: 0.3 }
          )
        );
      }
    }
  }
  const shade = { fill: blend(theme.ink, theme.paper, 0.07) };
  /** The days between two moments that fulfill a condition, those beside each other as one. */
  const daysOf = (start: number, end: number, isIn: (day: number) => boolean) => {
    const found: [number, number][] = [];
    for (let day = dayOf(Math.max(start, from)); day < Math.min(end, to); day += DAY) {
      const last = found.at(-1);
      if (!isIn(day)) {
        continue;
      }
      if (last?.[1] === day) {
        last[1] = day + DAY;
      } else {
        found.push([day, day + DAY]);
      }
    }
    return found.map(([a, b]) => [x(Math.max(a, start)), x(Math.min(b, end))]);
  };
  if (!gantt.closed.isEmpty && (unit === 'hour' || unit === 'day' || unit === 'week')) {
    for (const [start, end] of daysOf(from, to, gantt.isFree)) {
      back.push(rect({ x: start, y: top, width: end - start, height: bottom - top }, shade));
    }
  }
  for (const { from: start, to: end, isOff, color, line: number } of days0) {
    if (color ?? !isOff) {
      const area = { x: x(start), y: top, width: x(end) - x(start), height: bottom - top };
      back.push(mark(number, rect(area, { fill: color ?? '#fde68a', opacity: 0.6 })));
    }
  }
  for (const [i, { words, center, number }] of labels.entries()) {
    const color = upright[i - days0.length]?.color ?? theme.text;
    parts.push(mark(number, drawText(words, center, markHead - (labelRows[i] + 1) * 20, color)));
  }

  // Bars and arrows.
  const colorOf = (task: Task): string => {
    if (task.state === 'cancelled') {
      return theme.paper;
    }
    if (task.color) {
      return task.color;
    }
    if (theme.series) {
      const base = seriesColor(theme, 0);
      return task.state === 'done'
        ? blend(base, theme.paper, 0.35)
        : task.state === 'active'
          ? base
          : blend(base, theme.paper, 0.65);
    }
    return blend(
      theme.ink,
      theme.paper,
      task.state === 'done' ? 0.14 : task.state === 'active' ? 0.45 : 0.28
    );
  };
  const barOf = (task: Task): Area => {
    const { y: rowTop, height } = rowOf.get(task.row ?? task)!;
    const start = x(task.start);
    return {
      x: start,
      y: rowTop + 6,
      width: Math.max(3, x(task.end) - start),
      height: height - 12,
    };
  };
  const visible = tasks.filter(({ start, end }) => isShown(start, end));
  const bars = visible.map((task) => {
    const area = barOf(task);
    const color = colorOf(task);
    const isUrgent = task.state === 'critical';
    const pen = {
      stroke: isUrgent ? URGENT : theme.border,
      width: isUrgent ? 2 : 1,
      dash: task.state === 'cancelled' ? '4 3' : undefined,
    };
    const words = layText(task.text, { size: 12, limit: 400 });
    /** The name behind the bar, for a task without a row of its own. */
    const beside = (at: number) =>
      drawText(words, at, area.y + (area.height - words.height) / 2, theme.text, {
        anchor: 'start',
        halo: theme.paper,
      });
    const middle = area.y + area.height / 2;
    if (task.isMilestone) {
      const r = 9;
      const at = area.x;
      return mark(
        task.line,
        (task.row ? beside(at + r + 4) : '') +
          shape(
            [
              [at, middle - r],
              [at + r, middle],
              [at, middle + r],
              [at - r, middle],
            ],
            { fill: task.color ?? theme.ink, ...pen }
          )
      );
    }
    const found = [rect(area, { fill: color, ...pen, round: 3 })];
    // The bar is pale on the days on which only this task rests.
    for (const [start, end] of daysOf(
      task.start,
      task.end,
      (day) => task.isFree(day) && !gantt.isFree(day)
    )) {
      found.push(
        rect(
          { x: start, y: area.y + 1, width: end - start, height: area.height - 2 },
          { fill: theme.paper, opacity: 0.7 }
        )
      );
    }
    if (task.progress) {
      found.push(
        rect(
          { ...area, y: area.y + area.height - 5, width: area.width * task.progress, height: 5 },
          { fill: theme.ink, round: 2 }
        )
      );
    }
    const hasRoom = words.width < area.width - 10 && task.progress === undefined;
    // The table has the names already, so a bar repeats them only in a wide chart.
    if (hasRoom && (task.row || !columns.some(({ key }) => key === 'task'))) {
      found.push(
        drawText(words, area.x + area.width / 2, middle - words.height / 2, textOn(color, theme))
      );
    } else if (task.row) {
      found.push(beside(area.x + area.width + 5));
    }
    return mark(task.line, found.join(''));
  });
  const arrows: string[] = [];
  const drawn = new Set(visible);
  const waits = gantt.waits.filter(
    ({ from: source, to: goal }) =>
      drawn.has(source) &&
      drawn.has(goal) &&
      // Bars that touch in one row need no arrow.
      ((source.row ?? source) !== (goal.row ?? goal) || x(goal.start) - x(source.end) > 20)
  );
  if (waits.length > 0) {
    const areas = new Map(
      visible.map((task) => {
        const area = barOf(task);
        return [task, task.isMilestone ? { ...area, x: area.x - 9, width: 18 } : area];
      })
    );
    const ends = waits.map((wait) => ({ from: areas.get(wait.from)!, to: areas.get(wait.to)! }));
    for (const [i, points] of linkBars(ends, [...areas.values(), ...notes], left).entries()) {
      const { color = theme.ink, isDotted } = waits[i];
      arrows.push(
        line(points, { stroke: color, dash: isDotted ? '3 3' : undefined }) +
          arrowHead(points.at(-2)!, points.at(-1)!, color, true)
      );
    }
  }
  const uprights = upright.map(({ at, color, line: number }) =>
    mark(
      number,
      line(
        [
          [x(at), markHead],
          [x(at), bottom],
        ],
        { stroke: color, width: 1.5, dash: '5 3' }
      )
    )
  );

  // Lines between the columns, and the outline.
  let at = 0;
  for (const [c, wide] of widths.entries()) {
    if (hasTitles) {
      const title: TextBlock = titles[c];
      parts.push(drawText(title, at + wide / 2, markHead + (HEAD - title.height) / 2, theme.text));
      if (c > 0) {
        parts.push(
          line(
            [
              [at, markHead],
              [at, bottom],
            ],
            thin
          )
        );
      }
    }
    at += wide;
  }
  parts.push(
    line(
      [
        [left, markHead],
        [left, bottom],
      ],
      { stroke: theme.border }
    ),
    line(
      [
        [0, top],
        [left + width, top],
      ],
      { stroke: theme.border }
    ),
    rect(
      { x: 0, y: markHead, width: left + width, height: bottom - markHead },
      { stroke: theme.border }
    )
  );
  return page(
    back.join('') +
      rows.join('') +
      parts.join('') +
      arrows.join('') +
      bars.join('') +
      uprights.join(''),
    { x: 0, y: 0, width: left + width, height: bottom },
    frame,
    theme
  );
};
