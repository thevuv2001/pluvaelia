import { DAY, readDate } from './time.js';

const WEEK = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
/** With no working day in ten years, there is none at all. */
const LIMIT = 3660;

export type IsFree = (time: number) => boolean;

export const dayOf = (time: number): number => Math.floor(time / DAY) * DAY;

/** 0 is Sunday. 1 January 1970 was a Thursday. */
export const weekdayOf = (time: number): number => (((Math.floor(time / DAY) + 4) % 7) + 7) % 7;

/** `saturday`, `Sat` or `saturdays` as a number. */
export const readWeekday = (text: string): number | undefined => {
  const word = text.toLowerCase().replace(/s$/, '');
  const found = WEEK.findIndex((day) => day === word || day.slice(0, 3) === word);
  return found < 0 ? undefined : found;
};

/** `2026-03-02` or `2026-03-02 to 2026-03-06`, up to the end of the last day. */
export const readStretch = (text: string): { from: number; to: number } | undefined => {
  const [first, last = first, ...more] = text.trim().split(/\s+to\s+/i);
  const [from, to] = [readDate(first), readDate(last)];
  return from === undefined || to === undefined || to < from || more.length > 0
    ? undefined
    : { from: dayOf(from), to: dayOf(to) + DAY };
};

/** Days written as a list: `weekends, friday, 2026-04-30 to 2026-05-03`. */
export class Days {
  readonly stretches: { from: number; to: number }[] = [];
  private readonly weekdays = new Set<number>();

  /** Adds the days, and returns the parts that are none. */
  add(text: string): string[] {
    return text.split(/\s*,\s*/).filter((part) => {
      const weekday = readWeekday(part);
      const stretch = readStretch(part);
      if (/^weekends?$/i.test(part)) {
        this.weekdays.add(0).add(6);
      } else if (weekday !== undefined) {
        this.weekdays.add(weekday);
      } else if (stretch) {
        this.stretches.push(stretch);
      } else {
        return true;
      }
      return false;
    });
  }

  get isEmpty(): boolean {
    return this.weekdays.size === 0 && this.stretches.length === 0;
  }

  has(time: number): boolean {
    return (
      this.weekdays.has(weekdayOf(time)) ||
      this.stretches.some(({ from, to }) => time >= from && time < to)
    );
  }
}

/** The first moment from here on at which somebody works. */
export const skipFree = (start: number, isFree: IsFree): number | undefined => {
  let at = start;
  for (let i = 0; i < LIMIT; i++) {
    if (!isFree(at)) {
      return at;
    }
    at = dayOf(at) + DAY;
  }
  return undefined;
};

/** Moves on by a time of work, over days on which nobody works. A negative length moves back. */
export const addWork = (start: number, length: number, isFree: IsFree): number | undefined => {
  const isBack = length < 0;
  let at = start;
  let rest = Math.abs(length);
  let skipped = 0;
  while (rest > 0) {
    const day = dayOf(isBack ? at - 1 : at);
    const edge = isBack ? day : day + DAY;
    if (isFree(day)) {
      if (++skipped > LIMIT) {
        return undefined;
      }
      at = edge;
      continue;
    }
    skipped = 0;
    const step = Math.min(rest, Math.abs(edge - at));
    at += isBack ? -step : step;
    rest -= step;
  }
  return at;
};
