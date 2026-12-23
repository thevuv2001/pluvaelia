/* cspell:disable */
import { defineDiagram } from '../core/diagram.js';
import type { Flow } from '../core/flow.js';
import { unquote } from '../core/grammar.js';
import { readDirection, takeColor } from '../core/outline.js';
import type { Problems, SourceLine } from '../core/source.js';
import { DAY, readDate } from '../core/time.js';
import { Chain, chainRules, readAfter, readWork } from '../core/work.js';
import type { IsFree } from '../core/workDays.js';
import { addWork, Days, readStretch, readWeekday, skipFree } from '../core/workDays.js';
import type { NestItem } from '../layout/nest.js';
import { placeNested } from '../layout/nest.js';
import { drawFlow } from '../render/flow.js';
import { drawGantt } from '../render/gantt.js';
import { drawJourney, drawTimeline, workShape } from '../render/schedule.js';

/* Gantt */

export interface Task {
  text: string;
  name?: string;
  start: number;
  /** The moment after the last one. */
  end: number;
  /** Tasks it waits for. */
  after: Task[];
  /** The task whose row it shares. */
  row?: Task;
  state?: 'done' | 'active' | 'critical' | 'cancelled';
  isMilestone: boolean;
  progress?: number;
  people: string[];
  color?: string;
  note?: string;
  /** Days on which this task rests, for everybody or only for its people. */
  isFree: IsFree;
  section?: number;
  line: number;
}

interface Draft {
  task: Task;
  details: string[];
  /** What it follows when it names nothing itself. */
  before: Draft[];
  line: SourceLine;
}

export type ColumnKey = 'task' | 'start' | 'end' | 'days' | 'who' | 'done';

export type Scale = 'day' | 'week' | 'month' | 'quarter' | 'year';

/** An arrow from one task to another. */
export interface Wait {
  from: Task;
  to: Task;
  isDotted?: boolean;
  color?: string;
}

export interface Gantt {
  tasks: Task[];
  sections: { text: string; color?: string; line: number }[];
  /** Colored days. A named day off keeps the shade of its days unless it has a color. */
  marks: {
    from: number;
    to: number;
    text: string;
    color?: string;
    isOff?: boolean;
    line: number;
  }[];
  /** Upright lines at a moment, or at the end of a task. */
  lines: { at?: number; name?: string; text: string; color?: string; line: SourceLine }[];
  today?: { at: number; color?: string; line: number };
  columns: { key: ColumnKey; title: string }[];
  calendar?: Scale;
  zoom: number;
  /** The days to show, when not all of them. */
  shown?: { from: number; to: number };
  hasDayNames: boolean;
  /** Numbers of weeks, those of the year unless they count from a number of their own. */
  weekNumbers?: { from?: number };
  /** The weekday that opens a week. 0 is Sunday. */
  weekStart: number;
  hasArrows: boolean;
  waits: Wait[];
  /** Arrows written by hand, as in `@a -.-> @b`. */
  links: { from: string; to: string; isDotted: boolean; color?: string; line: SourceLine }[];
  isFree: IsFree;
  format?: string;
  /** The day the project begins. */
  start?: number;
  chain: Chain<Draft>;
  drafts: Draft[];
  closed: Days;
  opened: Days;
  /** Days off of one person, by name. */
  off: Map<string, Days>;
  problems: Problems;
}

const COLUMN = /^(task|start|end|days|who|done)(?:\s+as\s+(.+))?$/i;
const SPAN: Record<string, number> = { w: 7 * DAY, d: DAY, h: DAY / 24, m: DAY / 1440 };

/** No plan needs more, and its days are counted one by one. */
const LONGEST = 36_525 * DAY;

const DETAILS =
  'Between the brackets stand a length such as 5d, after @name, before @name, with @name, +2d, from 2026-03-02, to 2026-03-06, pause 2026-03-04, row @name, done, active, critical, cancelled or 40%.';

/** `Ann 50%` works half of the time. */
const readPerson = (text: string): { name: string; load: number } => {
  const [, name = text, load = '100'] = /^(.+?)\s+(\d+)\s*%$/.exec(text) ?? [];
  return { name: name.toLowerCase(), load: Math.max(1, Number(load)) / 100 };
};

const today = (): number => {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours());
};

const schedule = (gantt: Gantt) => {
  const { drafts, problems, waits, off } = gantt;
  gantt.chain.finish();
  const byName = new Map(drafts.map((draft) => [draft.task.name, draft]));
  const styles = new Map<string, Gantt['links'][number]>();
  for (const link of gantt.links) {
    const goal = byName.get(link.to);
    if (goal) {
      goal.details.push(`after @${link.from}`);
      styles.set(`${link.from} ${link.to}`, link);
    } else {
      problems.add(link.line, `No task has the name @${link.to}.`);
    }
  }
  const done = new Set<Task>();
  const work = ({ task, details, before, line }: Draft, way: Task[]) => {
    if (done.has(task)) {
      return;
    }
    const find = (name: string): Draft | undefined => {
      const other = byName.get(name);
      if (!other) {
        problems.add(line, `No task has the name @${name}.`);
      }
      return other;
    };
    /** Makes sure that the other task has its dates. */
    const wait = (other: Draft): boolean => {
      if (way.includes(other.task) || other.task === task) {
        problems.add(
          line,
          `Tasks wait for each other in a circle at ${other.task.name ? `@${other.task.name}` : other.task.text}.`
        );
        return false;
      }
      work(other, [...way, task]);
      return true;
    };
    const follow = (other: Draft) => {
      if (!wait(other)) {
        return;
      }
      // Nobody waits for work that was cancelled, but for what came before it.
      const isCancelled = other.task.state === 'cancelled' && other.task.after.length > 0;
      for (const source of isCancelled ? other.task.after : [other.task]) {
        task.after.push(source);
        const style = styles.get(`${other.task.name} ${task.name}`);
        if (style || gantt.hasArrows) {
          waits.push({
            from: source,
            to: task,
            isDotted: style?.isDotted,
            color: style?.color,
          });
        }
      }
    };
    let from: number | undefined;
    let end: number | undefined;
    let length: number | undefined;
    let lag = 0;
    let isLinked = false;
    const starts: number[] = [];
    const pause = new Days();
    for (const detail of details) {
      const after = readAfter(detail);
      const span = /^([+-]?)(\d+(?:\.\d+)?)\s*([dhmw])$/i.exec(detail);
      const [, word = '', rest = ''] =
        /^(from|to|before|with|row|pause)\s+(.+)$/i.exec(detail) ?? [];
      const names = rest.split(/\s+/).map((name) => name.replace(/^@/, ''));
      const date = readDate(rest);
      const kind = word.toLowerCase();
      if (after) {
        isLinked = true;
        for (const other of after.map(find)) {
          if (other) {
            follow(other);
          }
        }
      } else if (kind === 'with') {
        isLinked = true;
        for (const other of names.map(find)) {
          if (other && wait(other)) {
            starts.push(other.task.start);
          }
        }
      } else if (kind === 'before') {
        for (const other of names.map(find)) {
          if (other && wait(other)) {
            end = Math.min(end ?? Infinity, other.task.start);
            if (gantt.hasArrows) {
              waits.push({ from: task, to: other.task });
            }
          }
        }
      } else if (kind === 'row') {
        task.row = find(names[0])?.task;
      } else if (kind === 'pause' && pause.add(rest).length === 0) {
        continue;
      } else if (span) {
        const value = Number(span[2]) * SPAN[span[3].toLowerCase()];
        if (span[1]) {
          lag = span[1] === '-' ? -value : value;
        } else {
          length = value;
        }
      } else if (kind === 'from' && date !== undefined) {
        from = date;
      } else if (kind === 'to' && date !== undefined) {
        end = date % DAY === 0 && !task.isMilestone ? date + DAY : date;
      } else if (/^(?:done|active|critical|cancelled)$/i.test(detail)) {
        task.state = detail.toLowerCase() as Task['state'];
      } else if (/^\d+(?:\.\d+)?\s*%$/.test(detail)) {
        task.progress = Math.min(1, Number.parseFloat(detail) / 100);
      } else {
        problems.add(line, `"${detail}" is not known. ${DETAILS}`);
      }
    }

    const people = task.people.map(readPerson);
    if (length !== undefined && people.length > 0) {
      length /= people.reduce((sum, { load }) => sum + load, 0) / people.length;
    }
    task.isFree = (time) =>
      gantt.isFree(time) ||
      pause.has(time) ||
      (people.length > 0 && people.every(({ name }) => off.get(name)?.has(time)));
    let isStuck = false;
    const never = () => {
      if (isStuck) {
        return undefined;
      }
      isStuck = true;
      problems.add(line, 'There is no day left on which this task can be worked on.');
      return undefined;
    };
    const move = (at: number, by: number) => {
      if (Math.abs(by) > LONGEST) {
        problems.add(line, 'A task takes or waits for at most 100 years.');
        return at + DAY;
      }
      return addWork(at, by, task.isFree) ?? never() ?? at + by;
    };

    // With an end and a length, the start is counted back.
    const isBack = end !== undefined && !isLinked && from === undefined;
    if (isBack && (length !== undefined || task.isMilestone)) {
      task.end = move(end!, lag);
      task.start = task.isMilestone ? task.end : move(task.end, -length!);
      done.add(task);
      return;
    }
    if (!isLinked && from === undefined) {
      for (const other of before) {
        follow(other);
      }
    }
    starts.push(
      ...task.after.map((other) => (other.state === 'cancelled' ? other.start : other.end))
    );
    let start = from ?? (starts.length > 0 ? Math.max(...starts) : gantt.start);
    if (start === undefined) {
      problems.add(
        line,
        'The first task needs a date to start. Write a line such as start 2026-03-02 above.'
      );
      start = 0;
    }
    start = lag === 0 ? start : move(start, lag);
    if (!task.isMilestone) {
      start = skipFree(start, task.isFree) ?? never() ?? start;
    }
    task.start = start;
    task.end = task.isMilestone ? start : (end ?? move(start, length ?? DAY));
    if (task.end < task.start) {
      problems.add(line, 'The end is before the start.');
      task.end = task.start + DAY;
    } else if (task.end - task.start > 2 * LONGEST) {
      problems.add(line, 'There are more than 200 years between the start and the end.');
      task.end = task.start + DAY;
    }
    done.add(task);
  };
  for (const draft of drafts) {
    work(draft, []);
  }
  for (const { task, line } of drafts) {
    const seen = new Set([task]);
    while (task.row?.row && !seen.has(task.row)) {
      seen.add(task.row);
      task.row = task.row.row;
    }
    if (task.row && (task.row === task || task.row.row)) {
      problems.add(line, 'This task shares a row with itself.');
      task.row = undefined;
    }
  }
  for (const mark of gantt.lines) {
    if (mark.name) {
      mark.at = byName.get(mark.name)?.task.end;
      if (mark.at === undefined) {
        problems.add(mark.line, `No task has the name @${mark.name}.`);
      }
    }
  }
};

/** Days without work, and their name. */
const close = (gantt: Gantt, days: Days, text: string, line: SourceLine): void => {
  for (const part of days.add(text)) {
    gantt.problems.add(
      line,
      `${part} is no day. Write weekends, a weekday such as friday, 2026-04-30, or 2026-04-30 to 2026-05-03.`
    );
  }
};

defineDiagram<Gantt>({
  id: 'gantt',
  keywords: ['gantt'],
  begin: (_, problems) => {
    const [closed, opened] = [new Days(), new Days()];
    return {
      tasks: [],
      sections: [],
      marks: [],
      lines: [],
      columns: [],
      zoom: 1,
      hasDayNames: false,
      weekStart: 1,
      hasArrows: false,
      waits: [],
      links: [],
      drafts: [],
      chain: new Chain(problems),
      closed,
      opened,
      off: new Map(),
      problems,
      isFree: (time) => closed.has(time) && !opened.has(time),
    };
  },
  rules: [
    ...chainRules,
    {
      pattern: 'start <day:text>',
      run: (gantt, { day = '' }) => {
        const date = readDate(day);
        if (date === undefined) {
          return false;
        }
        gantt.start = date;
      },
    },
    {
      pattern: 'exclude <days:text> : <text>',
      run: (gantt, { days = '', text = '' }, line) => {
        const named = new Days();
        const { text: words, color } = takeColor(text);
        close(gantt, named, days, line);
        gantt.closed.add(days);
        if (named.stretches.length === 0) {
          gantt.problems.add(line, 'Only dates can have a name, not days of every week.');
        }
        for (const { from, to } of named.stretches) {
          gantt.marks.push({
            from,
            to,
            text: unquote(words),
            color,
            isOff: true,
            line: line.number,
          });
        }
      },
    },
    {
      pattern: 'exclude <days:text>',
      run: (gantt, { days = '' }, line) => close(gantt, gantt.closed, days, line),
    },
    {
      pattern: 'include <days:text>',
      run: (gantt, { days = '' }, line) => close(gantt, gantt.opened, days, line),
    },
    {
      pattern: '<who:text> off : <days:text>',
      run: (gantt, { who = '', days = '' }, line) => {
        for (const person of who.split(/\s*,\s*/)) {
          const name = unquote(person).toLowerCase();
          const own = gantt.off.get(name) ?? new Days();
          gantt.off.set(name, own);
          close(gantt, own, days, line);
        }
      },
    },
    {
      pattern: 'calendar day|week|month|quarter|year',
      run: (gantt, _, line) => {
        gantt.calendar = line.text.split(/\s+/)[1].toLowerCase() as Scale;
      },
    },
    {
      pattern: 'zoom <value:text>',
      run: (gantt, { value }, line) => {
        const zoom = Number(value);
        if (!(zoom >= 0.25 && zoom <= 8)) {
          gantt.problems.add(line, 'zoom takes a number from 0.25 to 8.');
          return;
        }
        gantt.zoom = zoom;
      },
    },
    {
      pattern: 'show <days:text>',
      run: (gantt, { days = '' }, line) => {
        gantt.shown = readStretch(days);
        if (!gantt.shown) {
          gantt.problems.add(line, 'Write the days to show as 2026-03-01 to 2026-03-31.');
        }
      },
    },
    { pattern: 'day names', run: (gantt) => void (gantt.hasDayNames = true) },
    {
      pattern: 'week numbers [from <first>]',
      run: (gantt, { first }, line) => {
        if (first !== undefined && !/^-?\d+$/.test(first)) {
          gantt.problems.add(line, 'Write a whole number, as in week numbers from 1.');
          return;
        }
        gantt.weekNumbers = { from: first === undefined ? undefined : Number(first) };
      },
    },
    {
      pattern: 'week begins <day>',
      run: (gantt, { day = '' }, line) => {
        const weekday = readWeekday(day);
        if (weekday === undefined) {
          gantt.problems.add(line, `${day} is no day of the week.`);
          return;
        }
        gantt.weekStart = weekday;
      },
    },
    {
      pattern: 'today [<day:text>]',
      run: (gantt, { day = '' }, line) => {
        const { text, color } = takeColor(day);
        const date = text ? readDate(text) : today();
        if (date === undefined) {
          return false;
        }
        gantt.today = {
          at: text && date % DAY === 0 ? date + DAY / 2 : date,
          color,
          line: line.number,
        };
      },
    },
    {
      pattern: 'line <at:text> : <text>',
      run: ({ lines, problems }, { at = '', text = '' }, line) => {
        const { text: words, color } = takeColor(text);
        const name = /^@(\S+)$/.exec(at)?.[1];
        const date = readDate(at);
        if (!name && date === undefined) {
          problems.add(
            line,
            'A line stands at a date or behind a task, as in line @design : Approved.'
          );
          return;
        }
        lines.push({ at: date, name, text: unquote(words), color, line });
      },
    },
    {
      pattern: '@<link:text>',
      run: ({ links }, { link = '' }, line) => {
        const { text, color } = takeColor(link);
        const [, from, way, to] = /^(\S+?)\s*(-->|-\.->)\s*@(\S+)$/.exec(text) ?? [];
        if (!from) {
          return false;
        }
        links.push({ from, to, isDotted: way === '-.->', color, line });
      },
    },
    { pattern: 'dates <format:text>', run: (gantt, { format }) => void (gantt.format = format) },
    { pattern: 'arrows', run: (gantt) => void (gantt.hasArrows = true) },
    {
      pattern: 'columns <list:text>',
      run: (gantt, { list = '' }, line) => {
        for (const part of list.split(/\s*,\s*/)) {
          const [, key, title] = COLUMN.exec(part) ?? [];
          if (!key) {
            gantt.problems.add(
              line,
              `There is no column ${part}. The columns are task, start, end, days, who and done.`
            );
            continue;
          }
          gantt.columns.push({
            key: key.toLowerCase() as ColumnKey,
            title: title ? unquote(title) : '',
          });
        }
      },
    },
    {
      pattern: 'mark <days:text> : <text>',
      run: ({ marks, problems }, { days = '', text = '' }, line) => {
        const stretch = readStretch(days);
        if (!stretch) {
          problems.add(line, 'Write days as 2026-03-12 or 2026-03-12 to 2026-03-13.');
          return;
        }
        const { text: words, color } = takeColor(text);
        marks.push({
          ...stretch,
          text: unquote(words),
          color,
          line: line.number,
        });
      },
    },
    {
      pattern: 'section <text>',
      run: ({ sections }, { text = '' }, line) => {
        const { text: words, color } = takeColor(text);
        sections.push({ text: unquote(words), color, line: line.number });
      },
    },
    {
      pattern: 'note : <text>',
      run: ({ tasks }, { text }) => {
        const last = tasks.at(-1);
        if (!last) {
          return false;
        }
        last.note = text;
      },
    },
    {
      pattern: '<source:text>',
      run: ({ tasks, drafts, sections, chain }, _, line) => {
        const found = readWork(line.text, ['milestone']);
        if (!found) {
          return false;
        }
        const { text, who, kind, details, name, color } = found;
        const task: Task = {
          text,
          name,
          start: 0,
          end: 0,
          after: [],
          isMilestone: kind === 'milestone',
          people: who,
          isFree: () => false,
          color,
          section: sections.length > 0 ? sections.length - 1 : undefined,
          line: line.number,
        };
        const draft: Draft = { task, details, before: [], line };
        draft.before = chain.add(draft);
        tasks.push(task);
        drafts.push(draft);
      },
    },
  ],
  explain: () => 'This line cannot be read. For example: Ann: Design [4d, done]',
  end: schedule,
  draw: drawGantt,
});

/* Timeline */

export interface Timeline {
  direction: 'TB' | 'LR';
  sections: { text: string; color?: string; line: number }[];
  periods: { text: string; events: string[]; color?: string; section?: number; line: number }[];
}

defineDiagram<Timeline>({
  id: 'timeline',
  keywords: ['timeline'],
  begin: (options, problems, line) => ({
    direction: readDirection(options, 'LR', problems, line),
    sections: [],
    periods: [],
  }),
  rules: [
    {
      pattern: 'section <text>',
      run: ({ sections }, { text = '' }, line) => {
        const { text: words, color } = takeColor(text);
        sections.push({ text: unquote(words), color, line: line.number });
      },
    },
    {
      pattern: ': <text>',
      run: ({ periods }, { text = '' }) => {
        const last = periods.at(-1);
        if (!last) {
          return false;
        }
        last.events.push(...text.split(/\s+:\s+/).map(unquote));
      },
    },
    {
      pattern: '<source:text>',
      run: ({ periods, sections }, _, line) => {
        const { text, color } = takeColor(line.text);
        const [period, ...events] = text.split(/\s+:\s+/).map(unquote);
        periods.push({
          text: period,
          events,
          color,
          section: sections.length > 0 ? sections.length - 1 : undefined,
          line: line.number,
        });
      },
    },
  ],
  draw: drawTimeline,
});

/* Journey */

export interface Journey {
  sections: { text: string; color?: string; line: number }[];
  steps: {
    text: string;
    score: number;
    people: string[];
    section?: number;
    color?: string;
    line: number;
  }[];
}

defineDiagram<Journey & { problems: Problems }>({
  id: 'journey',
  keywords: ['journey'],
  begin: (_, problems) => ({ sections: [], steps: [], problems }),
  rules: [
    {
      pattern: 'section <text>',
      run: ({ sections }, { text = '' }, line) => {
        const { text: words, color } = takeColor(text);
        sections.push({ text: unquote(words), color, line: line.number });
      },
    },
    {
      pattern: '<source:text>',
      run: ({ sections, steps, problems }, _, line) => {
        const { text, who, details, color } = readWork(line.text) ?? {};
        const value = Number(details?.[0]);
        if (!text || details?.length !== 1 || Number.isNaN(value)) {
          return false;
        }
        if (value < 1 || value > 5) {
          problems.add(line, 'A score is from 1 to 5.');
        }
        steps.push({
          text,
          score: Math.min(5, Math.max(1, value)),
          people: who ?? [],
          section: sections.length > 0 ? sections.length - 1 : undefined,
          color,
          line: line.number,
        });
      },
    },
  ],
  explain: () =>
    'A step has people, words and a score from 1 to 5. For example: Customer: Find the form [4]',
  draw: drawJourney,
});

/* PERT */

export interface Work {
  name?: string;
  label: string;
  length: number;
  /** The best, the likely and the worst case. */
  guesses?: number[];
  who: string[];
  details: string[];
  before: Work[];
  after: Work[];
  color?: string;
  line: SourceLine;
  early: [number, number];
  late: [number, number];
}

interface Pert {
  works: Work[];
  chain: Chain<Work>;
  unit?: string;
  problems: Problems;
  direction: 'TB' | 'LR';
}

const readLength = (work: Work, problems: Problems): string[] | undefined => {
  let after: string[] | undefined;
  for (const detail of work.details) {
    const names = readAfter(detail);
    const numbers = detail.split(/\s*\/\s*/).map(Number);
    if (names) {
      after = [...(after ?? []), ...names];
    } else if ((numbers.length === 1 || numbers.length === 3) && numbers.every((n) => n >= 0)) {
      const [best, likely, worst] = numbers;
      work.guesses = numbers.length === 3 ? numbers : undefined;
      work.length = work.guesses ? (best + 4 * likely + worst) / 6 : best;
    } else {
      problems.add(
        work.line,
        `"${detail}" is not known. Between the brackets stand a length such as 4 or 2/3/7, and after @name.`
      );
    }
  }
  return after;
};

const plan = ({ works, chain, problems }: Pert) => {
  chain.finish();
  const byName = new Map(works.map((work) => [work.name, work]));
  const order: Work[] = [];
  const state = new Map<Work, 1 | 2>();
  const visit = (work: Work) => {
    state.set(work, 1);
    const wait = (other: Work | undefined, name: string) => {
      if (!other || state.get(other) === 1) {
        problems.add(
          work.line,
          other
            ? `Tasks wait for each other in a circle at ${name}.`
            : `No task has the name ${name}.`
        );
        return;
      }
      if (!state.has(other)) {
        visit(other);
      }
      work.after.push(other);
    };
    const names = readLength(work, problems);
    for (const name of names ?? []) {
      wait(byName.get(name), `@${name}`);
    }
    for (const other of names ? [] : work.before) {
      wait(other, other.label);
    }
    state.set(work, 2);
    order.push(work);
  };
  for (const work of works) {
    if (!state.has(work)) {
      visit(work);
    }
  }
  for (const work of order) {
    const start = Math.max(0, ...work.after.map(({ early }) => early[1]));
    work.early = [start, start + work.length];
  }
  const end = Math.max(0, ...order.map(({ early }) => early[1]));
  for (const work of [...order].reverse()) {
    const next = order.filter(({ after }) => after.includes(work));
    const last = Math.min(end, ...next.map(({ late }) => late[0]));
    work.late = [last - work.length, last];
  }
};

const isCritical = ({ early, late }: Work) => Math.abs(late[0] - early[0]) < 1e-6;

defineDiagram<Pert>({
  id: 'pert',
  keywords: ['pert'],
  begin: (options, problems, line) => ({
    works: [],
    chain: new Chain(problems),
    problems,
    direction: readDirection(options, 'LR', problems, line),
  }),
  rules: [
    ...chainRules,
    {
      pattern: 'unit <text>',
      run: (pert, { text }) => {
        if (pert.works.length > 0) {
          return false;
        }
        pert.unit = text;
      },
    },
    {
      pattern: '<source:text>',
      run: ({ works, chain }, _, line) => {
        const found = readWork(line.text);
        if (!found || found.details.length === 0) {
          return false;
        }
        const { text, who, details, name, color } = found;
        const work: Work = {
          name,
          label: text,
          length: 0,
          who,
          details,
          before: [],
          after: [],
          color,
          line,
          early: [0, 0],
          late: [0, 0],
        };
        work.before = chain.add(work);
        works.push(work);
      },
    },
  ],
  explain: () => 'This line cannot be read. For example: : Design [4, after @A] @B',
  end: plan,
  draw: ({ works, unit, direction }, frame, theme) => {
    const items = works.map((_, node): NestItem => ({ node, children: [], beside: [] }));
    const root: NestItem = { children: items, beside: [] };
    for (const item of items) {
      item.parent = root;
    }
    const pairs = works.flatMap((work, to) =>
      work.after.map((other): [number, number] => [works.indexOf(other), to])
    );
    const flow: Flow = {
      direction,
      nodes: works.map((work, id) => ({
        id,
        kind: 'part',
        label: '',
        line: work.line.number,
        shape: workShape(work, isCritical(work), unit),
      })),
      edges: pairs.map(([from, to]) => ({
        from,
        to,
        style: 'link',
        ends: [undefined, 'open'],
        isStrong:
          isCritical(works[from]) &&
          isCritical(works[to]) &&
          Math.abs(works[from].early[1] - works[to].early[0]) < 1e-6,
      })),
      lanes: [],
      pools: [],
      groups: [],
      isApart: true,
      placed: placeNested(
        root,
        pairs.map(([from, to]) => ({ from: items[from], to: items[to] })),
        works.length
      ),
    };
    return drawFlow(flow, frame, theme);
  },
});
