/* cspell:disable */
import { LARGEST, readAmount } from '../core/amount.js';
import { defineDiagram } from '../core/diagram.js';
import { unquote } from '../core/grammar.js';
import { takeColor } from '../core/outline.js';
import type { Problems, SourceLine } from '../core/source.js';
import { readDate, writeDate } from '../core/time.js';
import { drawTiming } from '../render/timing.js';

export interface Change {
  time: number;
  /** Undefined where nothing is known. */
  state?: string;
  color?: string;
  note?: string;
  line: number;
}

export interface Signal {
  id: string;
  kind: 'robust' | 'concise' | 'binary' | 'clock' | 'analog';
  label: string;
  /** Names of the states from the lowest on. */
  states: string[];
  changes: Change[];
  period?: number;
  range?: [number, number];
  color?: string;
  line: number;
}

export interface Timing {
  signals: Map<string, Signal>;
  now: number;
  times: Map<number, string>;
  messages: { from: string; to: string; start: number; end: number; text: string; line: number }[];
  spans: { id: string; from: number; to: number; text: string; line: number }[];
  highlights: { from: number; to: number; text: string; color?: string; line: number }[];
  hasTimes: boolean;
  problems: Problems;
}

const KINDS = 'robust|concise|binary|clock|analog';

/** `100`, `+50`, `1:15:00` and `2026-03-01` as numbers. */
const readTime = (text: string, now: number): number | undefined => {
  const plain = /^(\+)?(-?\d+(?:\.\d+)?)$/.exec(text);
  if (plain) {
    return Number(plain[2]) + (plain[1] ? now : 0);
  }
  const clock = /^(\+)?(\d+):(\d{2})(?::(\d{2}))?$/.exec(text);
  if (clock) {
    const [, plus, a, b, c] = clock;
    const seconds = Number(a) * 3600 + Number(b) * 60 + Number(c ?? 0);
    return seconds + (plus ? now : 0);
  }
  return readDate(text);
};

const timeOf = (timing: Timing, text: string, line: SourceLine): number => {
  const time = readTime(text.trim().replace(/^@/, ''), timing.now);
  if (time === undefined || Math.abs(time) > LARGEST) {
    timing.problems.add(line, `${text} is not a time.`);
    return timing.now;
  }
  if (!timing.times.has(time)) {
    const isDate = readDate(text) !== undefined;
    timing.times.set(
      time,
      isDate ? writeDate(time, 'DD/MM') : text.startsWith('+') ? String(time) : text
    );
  }
  return time;
};

const signalOf = (timing: Timing, source: string, line: SourceLine): Signal | undefined => {
  const signal = timing.signals.get(unquote(source));
  if (!signal) {
    timing.problems.add(
      line,
      `${source} is not declared. For example: robust ${source} as Browser`
    );
  }
  return signal;
};

defineDiagram<Timing>({
  id: 'timing',
  keywords: ['timing'],
  begin: (_, problems) => ({
    signals: new Map(),
    now: 0,
    times: new Map(),
    messages: [],
    spans: [],
    highlights: [],
    hasTimes: true,
    problems,
  }),
  rules: [
    {
      pattern: `${KINDS} <rest:text>`,
      run: ({ signals }, { rest = '' }, line) => {
        const { text, color } = takeColor(rest);
        const match =
          /^("[^"]+"|\S+)(?:\s+as\s+("[^"]*"|.+?))?(?:\s*\[([^\]]*)])?(?:\s+every\s+([\d.]+))?(?:\s+from\s+(-?[\d.]+)\s+to\s+(-?[\d.]+))?$/i.exec(
            text
          );
        if (!match) {
          return false;
        }
        const [, id, label, states, period, low, high] = match;
        const kind = line.text.split(/\s/)[0].toLowerCase() as Signal['kind'];
        signals.set(unquote(id), {
          id: unquote(id),
          kind,
          label: label ? unquote(label) : unquote(id),
          states: states ? states.split(/\s*,\s*/).map(unquote) : [],
          changes: [],
          period: period ? Number(period) : undefined,
          range: low === undefined ? undefined : [Number(low), Number(high)],
          color,
          line: line.number,
        });
      },
    },
    { pattern: 'times off', run: (timing) => void (timing.hasTimes = false) },
    {
      pattern: '@ <time:text>',
      run: (timing, { time = '' }, line) => {
        if (/\s/.test(time) && readDate(time) === undefined) {
          return false;
        }
        timing.now = timeOf(timing, time, line);
      },
    },
    {
      pattern: 'highlight <from:text> to <to:text> [: <text>]',
      run: (timing, _, line) => {
        const { text, color } = takeColor(line.text);
        const match =
          /^highlight\s+(\S+)\s+to\s+([^\s:]+(?:(?::\d{2}){1,2})?)(?:\s*:\s+(.+))?$/i.exec(text);
        if (!match) {
          return false;
        }
        timing.highlights.push({
          from: timeOf(timing, match[1], line),
          to: timeOf(timing, match[2], line),
          text: match[3] ? unquote(match[3]) : '',
          color,
          line: line.number,
        });
      },
    },
    {
      pattern: '<source:text>',
      run: (timing, _, line) => {
        const { text, color } = takeColor(line.text);
        const state = /^("[^"]+"|\S+)\s+is\s+("[^"]*"|.+?)(?:\s+:\s+(.+))?$/i.exec(text);
        if (state) {
          const signal = signalOf(timing, state[1], line);
          const name = unquote(state[2]);
          const isHidden = name === '-';
          if (signal?.kind === 'analog' && Number.isNaN(readAmount(name))) {
            timing.problems.add(line, `An analog signal takes numbers, not ${name}.`);
            return;
          }
          signal?.changes.push({
            time: timing.now,
            state: isHidden ? undefined : name,
            color,
            note: state[3],
            line: line.number,
          });
          if (signal && !isHidden && !signal.states.includes(name)) {
            signal.states.push(name);
          }
          if (!timing.times.has(timing.now)) {
            timing.times.set(timing.now, String(timing.now));
          }
          return;
        }
        const span = /^("[^"]+"|\S+)\s+@(\S+)\s+<->\s+@(\S+)(?:\s+:\s+(.+))?$/.exec(line.text);
        if (span) {
          const signal = signalOf(timing, span[1], line);
          if (signal) {
            timing.spans.push({
              id: signal.id,
              from: timeOf(timing, span[2], line),
              to: timeOf(timing, span[3], line),
              text: unquote(span[4] ?? ''),
              line: line.number,
            });
          }
          return;
        }
        const message = /^("[^"]+"|\S+)\s+-->\s+("[^"]+"|\S+)(?:\s+@(\S+))?(?:\s+:\s+(.+))?$/.exec(
          line.text
        );
        if (message) {
          const [from, to] = [
            signalOf(timing, message[1], line),
            signalOf(timing, message[2], line),
          ];
          if (from && to) {
            timing.messages.push({
              from: from.id,
              to: to.id,
              start: timing.now,
              end: message[3] ? timeOf(timing, message[3], line) : timing.now,
              text: unquote(message[4] ?? ''),
              line: line.number,
            });
          }
          return;
        }
        return false;
      },
    },
  ],
  explain: () => 'This line cannot be read. For example: Web is Waiting',
  draw: drawTiming,
});
