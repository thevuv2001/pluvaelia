/* cspell:disable */
import { unquote } from './grammar.js';
import { takeColor, takeName } from './outline.js';
import type { Problems, SourceLine } from './source.js';

/*
 * One piece of work, written like a step of an activity:
 *
 *     who, who kind: words [detail, detail] #color @name
 */
export interface WorkLine {
  who: string[];
  /** The last word in front of the colon, when it is one of the kinds. */
  kind?: string;
  text: string;
  details: string[];
  color?: string;
  name?: string;
}

const LINE = /^([^:]*?)\s*:(?![\d/])\s*(.+)$/s;
const DETAILS = /^(.*?)\s*\[([^[\]]*)]$/s;

const listOf = (text: string) => text.split(/\s*,\s*/).filter(Boolean);

/** Takes a color and a name off the end, whichever comes first. */
export const takeEnd = (source: string): { text: string; color?: string; name?: string } => {
  let text = source;
  let color: string | undefined;
  let name: string | undefined;
  for (;;) {
    const colored = color ? undefined : takeColor(text);
    if (colored?.color) {
      ({ text, color } = colored);
      continue;
    }
    const named = name ? undefined : takeName(text);
    if (named?.name) {
      ({ text, name } = named);
      continue;
    }
    return { text, color, name };
  }
};

/** Reads the line, or returns undefined when it has no colon. */
export const readWork = (source: string, kinds: string[] = []): WorkLine | undefined => {
  const [, head, rest] = LINE.exec(source) ?? [];
  if (rest === undefined) {
    return undefined;
  }
  const { text: words, color, name } = takeEnd(rest);
  const [, text = words, details = ''] = DETAILS.exec(words) ?? [];
  const last = /\S+$/.exec(head)?.[0].toLowerCase();
  const kind = last && kinds.includes(last) ? last : undefined;
  const who = kind ? head.slice(0, -kind.length).trim() : head;
  return {
    who: listOf(who).map(unquote),
    kind,
    text: unquote(text),
    details: listOf(details),
    color,
    name,
  };
};

/** The names behind `after`, such as `after @a @b`. */
export const readAfter = (detail: string): string[] | undefined => {
  const [, names] = /^after\s+(.+)$/i.exec(detail) ?? [];
  return names?.split(/\s+/).map((name) => name.replace(/^@/, ''));
};

/** Work follows the work above it. Between `fork` and `join` several rows of it run side by side. */
export class Chain<Work> {
  private tips: Work[] = [];
  private readonly open: { before: Work[]; ends: Set<Work>; line: SourceLine }[] = [];

  constructor(private readonly problems: Problems) {}

  /** Puts a piece of work at the end, and returns what it comes after. */
  add(work: Work): Work[] {
    const before = this.tips;
    this.tips = [work];
    return before;
  }

  fork(line: SourceLine): void {
    this.open.push({ before: this.tips, ends: new Set(), line });
  }

  /** Begins the next row, or joins them all. */
  turn(line: SourceLine, isLast: boolean): void {
    const fork = this.open.at(-1);
    if (!fork) {
      this.problems.add(line, 'There is no open fork above this line.');
      return;
    }
    for (const tip of this.tips) {
      fork.ends.add(tip);
    }
    this.tips = fork.before;
    if (isLast) {
      this.tips = [...fork.ends].filter(
        (work) => fork.ends.size === 1 || !fork.before.includes(work)
      );
      this.open.pop();
    }
  }

  finish(): void {
    for (const { line } of this.open) {
      this.problems.add(line, 'This fork has no join line.');
    }
  }
}

/** The lines of a chain, for every type that has one. */
export const chainRules = [
  { pattern: 'fork', run: ({ chain }: Chained, _: unknown, line: SourceLine) => chain.fork(line) },
  {
    pattern: 'and',
    run: ({ chain }: Chained, _: unknown, line: SourceLine) => chain.turn(line, false),
  },
  {
    pattern: 'join',
    run: ({ chain }: Chained, _: unknown, line: SourceLine) => chain.turn(line, true),
  },
];

interface Chained {
  chain: { fork: (line: SourceLine) => void; turn: (line: SourceLine, isLast: boolean) => void };
}
