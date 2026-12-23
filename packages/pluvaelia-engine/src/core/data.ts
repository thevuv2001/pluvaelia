/* cspell:disable */
import type { SourceLine } from './source.js';

/** A value of JSON or YAML, with the line it stands on. */
export interface Value {
  line: number;
  /** Set for a simple value. Words are told apart from numbers by `isText`. */
  text?: string;
  isText?: boolean;
  /** Set for an object or a list. */
  entries?: { key: string; value: Value; line: number }[];
  isList?: boolean;
}

export class DataError extends Error {
  constructor(
    readonly line: number,
    message: string
  ) {
    super(message);
    this.name = 'DataError';
  }
}

const ESCAPES: Record<string, string> = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f' };

/** Reads JSON, and the flow style of YAML when `isLoose` is set. */
class FlowReader {
  private at = 0;

  constructor(
    private readonly source: string,
    private readonly lineOf: (at: number) => number,
    private readonly isLoose: boolean
  ) {}

  readAll(): Value {
    const value = this.value();
    this.space();
    if (this.at < this.source.length) {
      this.fail('There is only one outermost value. This stands behind it.');
    }
    return value;
  }

  private fail(message: string): never {
    throw new DataError(this.lineOf(Math.min(this.at, this.source.length - 1)), message);
  }

  private space() {
    while (/\s/.test(this.source[this.at] ?? '')) {
      this.at++;
    }
  }

  private value(): Value {
    this.space();
    const line = this.lineOf(this.at);
    const letter = this.source[this.at];
    if (letter === '{' || letter === '[') {
      return this.group(letter === '[', line);
    }
    if (letter === '"' || (this.isLoose && letter === "'")) {
      return { text: this.quoted(), isText: true, line };
    }
    const rest = this.source.slice(this.at);
    const found = this.isLoose
      ? /^[^\n,[\]{}]+/.exec(rest)?.[0].trimEnd()
      : /^(?:-?\d+(?:\.\d+)?(?:[Ee][+-]?\d+)?|true|false|null)(?![\p{L}\d])/u.exec(rest)?.[0];
    if (!found) {
      this.fail('A value is needed here: words in "…", a number, true, false, null, {…} or […].');
    }
    this.at += found.length;
    return { text: found, isText: this.isLoose && isWords(found), line };
  }

  private quoted(): string {
    const end = this.source[this.at++];
    let text = '';
    while (this.source[this.at] !== end) {
      const letter = this.source[this.at++];
      if (letter === undefined || letter === '\n') {
        this.at--;
        this.fail('These words have no closing quote.');
      }
      if (letter !== '\\' || end === "'") {
        text += letter;
        continue;
      }
      const next = this.source[this.at++];
      if (next === 'u') {
        text += String.fromCodePoint(
          Number.parseInt(this.source.slice(this.at, this.at + 4), 16) || 63
        );
        this.at += 4;
      } else {
        text += ESCAPES[next] ?? next;
      }
    }
    this.at++;
    return text;
  }

  private group(isList: boolean, line: number): Value {
    const end = isList ? ']' : '}';
    const entries: NonNullable<Value['entries']> = [];
    this.at++;
    for (;;) {
      this.space();
      if (this.source[this.at] === end) {
        this.at++;
        return { entries, isList, line };
      }
      if (this.at >= this.source.length) {
        this.at = this.source.length - 1;
        this.fail(`${end} is missing.`);
      }
      const own = this.lineOf(this.at);
      let key = String(entries.length);
      if (!isList) {
        key = this.key();
      }
      entries.push({ key, value: this.value(), line: own });
      this.space();
      if (this.source[this.at] === ',') {
        this.at++;
        this.space();
        if (this.source[this.at] === end && !this.isLoose) {
          this.fail('No comma stands behind the last item.');
        }
      } else if (this.source[this.at] !== end) {
        this.fail(`A comma or ${end} is missing before this.`);
      }
    }
  }

  private key(): string {
    const letter = this.source[this.at];
    let key: string;
    if (letter === '"' || (this.isLoose && letter === "'")) {
      key = this.quoted();
    } else {
      const bare =
        this.isLoose && /^[^\s,:[\]{}][^\n,:[\]{}]*/.exec(this.source.slice(this.at))?.[0];
      if (!bare) {
        this.fail('The name of an entry stands in "…".');
      }
      this.at += bare.length;
      key = bare.trim();
    }
    this.space();
    if (this.source[this.at] !== ':') {
      this.fail('The colon behind the name is missing.');
    }
    this.at++;
    return key;
  }
}

const isWords = (text: string) =>
  !/^(?:[+-]?[\d.]+(?:e[+-]?\d+)?|true|false|null|~|yes|no)$/i.test(text);

export const readJson = (lines: SourceLine[]): Value => {
  const starts: number[] = [];
  let source = '';
  for (const { text } of lines) {
    starts.push(source.length);
    source += `${text}\n`;
  }
  const lineOf = (at: number) => {
    let i = starts.length - 1;
    while (i > 0 && starts[i] > at) {
      i--;
    }
    return lines[i]?.number ?? 1;
  };
  return new FlowReader(source.trimEnd(), lineOf, false).readAll();
};

const KEY = /^("(?:[^"\\]|\\.)*"|'[^']*'|[^\s"#'[\]{}-][^#]*?|-[^\s#][^#]*?)\s*:(?:\s+(.*))?$/s;

/** Reads the parts of YAML that files use: maps, lists, values, blocks of text and flow style. */
class YamlReader {
  private at = 0;

  constructor(private readonly lines: SourceLine[]) {}

  readAll(): Value {
    const value = this.block(this.lines[0].column);
    const rest = this.lines[this.at];
    if (rest) {
      throw new DataError(rest.number, 'This line is moved in unlike the ones above.');
    }
    return value;
  }

  private block(column: number): Value {
    const { text, number } = this.lines[this.at];
    const isList = /^-(?:\s|$)/.test(text);
    if (!isList && !KEY.test(text)) {
      this.at++;
      return this.scalar(text, number, column);
    }
    const entries: NonNullable<Value['entries']> = [];
    while (this.at < this.lines.length) {
      const line = this.lines[this.at];
      if (line.column !== column || /^-(?:\s|$)/.test(line.text) !== isList) {
        break;
      }
      if (isList) {
        const rest = line.text.slice(1).trim();
        const key = String(entries.length);
        if (rest && KEY.test(rest)) {
          // `- name: x` opens a map that goes on below its first name.
          const inner = line.column + line.text.length - line.text.slice(1).trimStart().length;
          this.lines[this.at] = { ...line, text: rest, column: inner };
          entries.push({ key, value: this.block(inner), line: line.number });
          continue;
        }
        this.at++;
        entries.push({ key, value: this.after(rest, line, column), line: line.number });
        continue;
      }
      const match = KEY.exec(line.text);
      if (!match) {
        throw new DataError(line.number, 'This line needs the form name: value.');
      }
      this.at++;
      entries.push({
        key: bare(match[1]),
        value: this.after(match[2] ?? '', line, column),
        line: line.number,
      });
    }
    return { entries, isList, line: number };
  }

  /** The value behind a name: on the same line, or moved in below it. */
  private after(source: string, line: SourceLine, column: number): Value {
    const text = uncomment(source).replace(/^[!&]\S+\s*/, '');
    const next = this.lines[this.at];
    if (text) {
      return this.scalar(text, line.number, column);
    }
    const isBelow =
      next &&
      (next.column > column ||
        (next.column === column && /^-(?:\s|$)/.test(next.text) && !/^-(?:\s|$)/.test(line.text)));
    return isBelow ? this.block(next.column) : { text: 'null', line: line.number };
  }

  private scalar(source: string, line: number, column: number): Value {
    let text = uncomment(source);
    if (/^[>|][+-]?\d?$/.test(text)) {
      const found: string[] = [];
      while (this.at < this.lines.length && this.lines[this.at].column > column) {
        found.push(this.lines[this.at++].text);
      }
      return { text: found.join(text.startsWith('|') ? '\n' : ' '), isText: true, line };
    }
    if (/^["'[{]/.test(text)) {
      // A group in flow style may go on over more lines.
      const isClosed = () =>
        !/^[[{]/.test(text) ||
        (text.match(/[[{]/g)?.length ?? 0) <= (text.match(/[\]}]/g)?.length ?? 0);
      while (!isClosed() && this.at < this.lines.length) {
        text += ` ${uncomment(this.lines[this.at++].text)}`;
      }
      return new FlowReader(text, () => line, true).readAll();
    }
    return { text, isText: isWords(text), line };
  }
}

const bare = (text: string) => text.trim().replace(/^(["'])(.*)\1$/s, '$2');
const uncomment = (text: string) =>
  /^["']/.test(text)
    ? text.replace(/^("(?:[^"\\]|\\.)*"|'[^']*')\s+#.*$/, '$1')
    : text.replace(/(?:^|\s+)#.*$/, '');

export const readYaml = (lines: SourceLine[]): Value =>
  new YamlReader(lines.filter(({ text }) => !text.startsWith('#') && text !== '---')).readAll();
