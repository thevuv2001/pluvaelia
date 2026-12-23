export interface Problem {
  /** Counted from 1. */
  line: number;
  column: number;
  length: number;
  message: string;
}

export interface SourceLine {
  text: string;
  number: number;
  column: number;
}

/** The lines that carry something: without comments and empty lines. */
export const readLines = (code: string): SourceLine[] =>
  code.split(/\r\n?|\n/).flatMap((raw, index) => {
    const text = raw.trim();
    return !text || text.startsWith('//')
      ? []
      : [{ text, number: index + 1, column: raw.length - raw.trimStart().length + 1 }];
  });

/** Collects what is wrong instead of stopping at it, so that the rest can still be drawn. */
export class Problems {
  readonly list: Problem[] = [];

  add(line: SourceLine, message: string): void {
    this.list.push({ line: line.number, column: line.column, length: line.text.length, message });
  }
}
