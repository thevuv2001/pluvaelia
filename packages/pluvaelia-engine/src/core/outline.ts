/* cspell:disable */
import { readColor } from './colors.js';
import { unquote } from './grammar.js';
import type { Problems, SourceLine } from './source.js';

/*
 * A line of a tree. How far it is moved in decides what it belongs to:
 *
 *     Text | detail | detail @name #color
 */
export interface Item {
  text: string;
  details: string[];
  /** The shape of its box, as in `pill: Text`. */
  shape?: string;
  color?: string;
  /** For arrows to it. */
  name?: string;
  line: number;
  children: Item[];
  parent?: Item;
  level: number;
}

/** Takes a color off the end of a text. `#12` is no color, so it stays in the text. */
export const takeColor = (text: string): { text: string; color?: string } => {
  const [, rest, end] = /^(.*?)\s*(#\w+)$/s.exec(text) ?? [];
  const color = end && readColor(end);
  return color ? { text: rest, color } : { text };
};

export const takeName = (text: string): { text: string; name?: string } => {
  const [, rest, name] = /^(.*?)\s*@([\p{L}_][\p{L}\p{N}_-]*)$/su.exec(text) ?? [];
  return name && rest ? { text: rest, name } : { text };
};

export const readItem = (source: string, line: SourceLine): Item => {
  const { text: colored, color } = takeColor(source);
  const { text, name } = takeName(colored);
  const [first, ...details] = text.split(/\s*\|\s*/);
  return {
    text: unquote(first),
    details: details.map(unquote).filter(Boolean),
    color,
    name,
    line: line.number,
    children: [],
    level: 0,
  };
};

export interface Link {
  from: Item;
  to: Item;
  isDashed: boolean;
  label?: string;
  line: number;
}

const LINK =
  /^@([\p{L}_][\p{L}\p{N}_-]*)\s*(-->|-\.->)\s*@([\p{L}_][\p{L}\p{N}_-]*)(?:\s*:\s*(.+))?$/u;

/** Reads a tree by the indentation of its lines. */
export class Outline {
  readonly roots: Item[] = [];
  readonly items: Item[] = [];
  readonly links: Link[] = [];
  private readonly open: { item: Item; column: number }[] = [];
  private readonly pending: { match: RegExpExecArray; line: SourceLine }[] = [];

  constructor(
    readonly problems: Problems,
    /** Whether everything hangs on one first line. */
    readonly isSingle = true
  ) {}

  add(source: string, line: SourceLine): Item | undefined {
    const link = LINK.exec(source);
    if (link) {
      this.pending.push({ match: link, line });
      return undefined;
    }
    while (this.open.length > 0 && this.open.at(-1)!.column >= line.column) {
      this.open.pop();
    }
    const parent = this.open.at(-1)?.item;
    if (!parent && this.isSingle && this.roots.length > 0) {
      this.problems.add(
        line,
        'There is only one line at the first level. Move this one in, so that it belongs to a line above.'
      );
      return undefined;
    }
    const item = readItem(source, line);
    item.parent = parent;
    item.level = parent ? parent.level + 1 : 0;
    (parent?.children ?? this.roots).push(item);
    this.items.push(item);
    this.open.push({ item, column: line.column });
    return item;
  }

  finish(opening: SourceLine): void {
    if (this.roots.length === 0) {
      this.problems.add(opening, 'There is no line below the type yet.');
    }
    const names = new Map(this.items.flatMap((item) => (item.name ? [[item.name, item]] : [])));
    for (const { match, line } of this.pending) {
      const [, from, arrow, to, label] = match;
      const missing = [from, to].find((name) => !names.has(name));
      if (missing) {
        this.problems.add(line, `No line has the name @${missing}.`);
        continue;
      }
      this.links.push({
        from: names.get(from)!,
        to: names.get(to)!,
        isDashed: arrow !== '-->',
        label: label && unquote(label),
        line: line.number,
      });
    }
  }
}

export const readDirection = (
  options: string,
  fallback: 'TB' | 'LR',
  problems: Problems,
  line: SourceLine
): 'TB' | 'LR' => {
  const word = options.trim().toUpperCase();
  if (word === 'TB' || word === 'LR') {
    return word;
  }
  if (word) {
    problems.add(line, `Only the direction TB or LR comes after the type, not ${options.trim()}.`);
  }
  return fallback;
};
