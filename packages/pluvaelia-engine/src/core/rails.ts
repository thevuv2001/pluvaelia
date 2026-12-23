/** A track that a railroad drawing can follow. */
export type Rail =
  | { type: 'word' | 'name' | 'remark'; text: string }
  | { type: 'row' | 'choice'; parts: Rail[] }
  | { type: 'maybe'; part: Rail }
  | { type: 'loop'; part: Rail; min: number; max: number };

export const rowOf = (parts: Rail[]): Rail =>
  parts.length === 1 ? parts[0] : { type: 'row', parts };

export const loopOf = (part: Rail, min: number, max: number): Rail =>
  max === 1 ? (min === 0 ? { type: 'maybe', part } : part) : { type: 'loop', part, min, max };

/** What is wrong with a rule, and where in its text. */
export class RailError extends Error {
  constructor(
    message: string,
    readonly at: number
  ) {
    super(message);
  }
}
