/* cspell:disable */
import type { Content } from '../render/svg.js';
import type { Theme } from '../render/theme.js';
import type { Frame } from './frame.js';
import { readFrame } from './frame.js';
import type { Values } from './grammar.js';
import { compile } from './grammar.js';
import type { Problem, SourceLine } from './source.js';
import { Problems, readLines } from './source.js';

export interface Rule<State> {
  pattern: string;
  /** Returns false when the line only looks like this rule, and the next rules may try it. */
  run: (state: State, values: Values, line: SourceLine) => void | false;
}

export interface DiagramType<State> {
  id: string;
  /** Words that open the type. */
  keywords: string[];
  begin: (options: string, problems: Problems, line: SourceLine) => State;
  rules: Rule<State>[];
  /** Lines between braces belong to the type, even when they look like a part of the frame. */
  braces?: boolean;
  /** Explains a line that no rule knows. */
  explain?: (state: State, line: SourceLine) => string;
  /** Called behind the last line, to find what is missing. */
  end?: (state: State) => void;
  draw: (state: State, frame: Frame, theme: Theme) => Content;
}

export interface Parsed {
  type: string;
  themeName?: string;
  frame: Frame;
  problems: Problems;
  draw: (theme: Theme) => Content;
}

type Read = (lines: SourceLine[], problems: Problems) => Omit<Parsed, 'type' | 'themeName'>;

const types = new Map<string, { id: string; read: Read }>();

export const defineDiagram = <State>(type: DiagramType<State>): void => {
  const rules = type.rules.map((rule) => ({ match: compile(rule.pattern), run: rule.run }));
  const read: Read = ([opening, ...lines], problems) => {
    const frame: Frame = {};
    const state = type.begin(opening.text.replace(/^\S+\s*/, ''), problems, opening);
    for (const line of readFrame(lines, frame, type.braces)) {
      const isRead = rules.some(({ match, run }) => {
        const values = match(line.text);
        return values && run(state, values, line) !== false;
      });
      if (!isRead) {
        problems.add(line, type.explain?.(state, line) ?? 'Pluvaelia cannot read this line.');
      }
    }
    type.end?.(state);
    return { frame, problems, draw: (theme) => type.draw(state, frame, theme) };
  };
  for (const keyword of type.keywords) {
    types.set(keyword.toLowerCase(), { id: type.id, read });
  }
};

export class PluvaeliaError extends Error {
  constructor(readonly problems: Problem[]) {
    super(describe(problems));
    this.name = 'PluvaeliaError';
  }
}

/** The problems as text, one on each line. */
export const describe = (problems: Problem[]): string =>
  problems.map(({ line, message }) => `Line ${line}: ${message}`).join('\n');

const opens = (code: string) => {
  const lines = readLines(code);
  let themeName: string | undefined;
  while (/^!theme\b/i.test(lines[0]?.text ?? '')) {
    themeName = lines.shift()?.text.slice(6).trim();
  }
  const word = lines[0]?.text.split(/\s/)[0].toLowerCase() ?? '';
  return { lines, themeName, type: types.get(word) };
};

/** The type of a diagram, or undefined when this engine does not have it. */
export const typeOf = (code: string): string | undefined => opens(code).type?.id;

export const parse = (code: string): Parsed => {
  const problems = new Problems();
  const { lines, themeName, type } = opens(code);
  if (!type) {
    const known = [...new Set([...types.values()].map(({ id }) => id))].join(', ');
    problems.add(
      lines[0] ?? { text: '', number: 1, column: 1 },
      `The first line names the type of diagram: ${known}.`
    );
    throw new PluvaeliaError(problems.list);
  }
  return { type: type.id, themeName, ...type.read(lines, problems) };
};
