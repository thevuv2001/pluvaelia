import { blend } from '../core/colors.js';
import type { Frame } from '../core/frame.js';
import type { Signal, Timing } from '../diagrams/timing.js';
import type { Area, Point } from './draw.js';
import { arrowHead, line, mark, page, rect, shape } from './draw.js';
import { seriesColor } from './series.js';
import type { Content } from './svg.js';
import { drawText, layText } from './text.js';
import type { Theme } from './theme.js';
import { textOn } from './theme.js';

const STEP = 26;

const isHigh = (state: string | undefined) => /^(?:high|1|on|true)$/i.test(state ?? '');

/** States of several parts below each other, on one axis of time. */
export const drawTiming = (timing: Timing, frame: Frame, theme: Theme): Content => {
  const signals = [...timing.signals.values()];
  const times = [...timing.times.keys()].sort((a, b) => a - b);
  if (signals.length === 0 || times.length === 0) {
    return page('', { x: 0, y: 0, width: 40, height: 20 }, frame, theme);
  }
  const small = (text: string, bold = false) => layText(text, { size: 12.5, bold, limit: 200 });
  const first = times[0];
  const lastTime = times.at(-1)!;
  const span = Math.max(1, lastTime - first);
  // The last state goes on for a while.
  const total = span * 1.16;
  let width = 560;
  for (const { kind, changes } of signals) {
    if (kind !== 'concise') {
      continue;
    }
    for (const [i, change] of changes.entries()) {
      const length = (changes[i + 1]?.time ?? first + total) - change.time;
      if (change.state && length > 0) {
        width = Math.max(
          width,
          Math.min(1400, ((small(change.state).width + 24) / length) * total)
        );
      }
    }
  }
  for (const [i, time] of times.entries()) {
    const next = times[i + 1];
    if (next !== undefined && timing.hasTimes) {
      const need =
        (small(timing.times.get(time)!).width + small(timing.times.get(next)!).width) / 2 + 8;
      width = Math.max(width, Math.min(1400, (need / (next - time)) * total));
    }
  }
  const names = signals.map(({ label }) => layText(label, { bold: true, limit: 150 }));
  const nameWidth = Math.max(...names.map((name) => name.width)) + 18;
  const stateWidth = Math.max(
    0,
    ...signals.flatMap((signal) =>
      signal.kind === 'robust' || signal.kind === 'binary'
        ? signal.states.map((state) => small(state).width + 14)
        : signal.kind === 'analog'
          ? [34]
          : []
    )
  );
  const left = nameWidth + stateWidth;
  const x = (time: number) => left + ((time - first) / total) * width;
  const heightOf = ({ kind, states }: Signal) =>
    kind === 'robust'
      ? Math.max(1, states.length) * STEP + 14
      : kind === 'concise'
        ? 48
        : kind === 'analog'
          ? 84
          : 52;
  const hasWords = timing.highlights.some(({ text }) => text);
  let y = hasWords ? 22 : 0;
  const top = y;
  const rows = new Map<string, { top: number; height: number; signal: Signal }>();
  const extra = (id: string) =>
    (timing.spans.some((one) => one.id === id) ? 24 : 0) +
    (timing.signals.get(id)!.changes.some(({ note }) => note) ? 24 : 0);
  for (const signal of signals) {
    const height = heightOf(signal);
    rows.set(signal.id, { top: y + 10, height, signal });
    y += height + 20 + extra(signal.id);
  }
  const bottom = y;
  const right = left + width;
  const back: string[] = [];
  const parts: string[] = [];
  const over: string[] = [];
  for (const { from, to, text, color, line: number } of timing.highlights) {
    const area: Area = { x: x(from), y: top, width: x(to) - x(from), height: bottom - top };
    back.push(mark(number, rect(area, { fill: color ?? blend(theme.ink, theme.paper, 0.08) })));
    if (text) {
      back.push(mark(number, drawText(small(text, true), area.x + area.width / 2, 2, theme.text)));
    }
  }
  /** Where a state of a part is drawn, for the arrows. */
  const levelOf = (id: string, time: number): number => {
    const { top: rowTop, height, signal } = rows.get(id)!;
    const state = signal.changes.findLast((change) => change.time <= time)?.state;
    if (signal.kind === 'robust') {
      const at = Math.max(0, signal.states.indexOf(state ?? ''));
      return rowTop + height - 12 - at * STEP - 1;
    }
    if (signal.kind === 'binary' || signal.kind === 'clock') {
      return isHigh(state) ? rowTop + 10 : rowTop + height - 8;
    }
    return rowTop + height / 2;
  };
  for (const [s, signal] of signals.entries()) {
    const { top: rowTop, height } = rows.get(signal.id)!;
    const middle = rowTop + height / 2;
    const color = signal.color ?? (theme.series ? seriesColor(theme, s) : theme.ink);
    const pen = { stroke: color, width: 1.8 };
    const found: string[] = [
      drawText(names[s], 8, middle - names[s].height / 2, theme.text, { anchor: 'start' }),
    ];
    const changes = [...signal.changes].sort((a, b) => a.time - b.time);
    const until = (i: number) => changes[i + 1]?.time ?? first + total;
    if (signal.kind === 'robust') {
      for (const [i, state] of signal.states.entries()) {
        const words = small(state);
        const level = rowTop + height - 12 - i * STEP;
        found.push(
          drawText(words, left - 8, level - words.height / 2, theme.text, { anchor: 'end' }),
          line(
            [
              [left, level],
              [right, level],
            ],
            { stroke: theme.border, width: 0.4, dash: '2 4' }
          )
        );
      }
      let points: Point[] = [];
      for (const [i, change] of changes.entries()) {
        if (change.state === undefined) {
          found.push(points.length > 1 ? line(points, pen) : '');
          points = [];
          continue;
        }
        const level = rowTop + height - 12 - signal.states.indexOf(change.state) * STEP;
        points.push([x(change.time), level], [x(until(i)), level]);
        if (change.color) {
          found.push(
            mark(
              change.line,
              rect(
                {
                  x: x(change.time),
                  y: level,
                  width: x(until(i)) - x(change.time),
                  height: rowTop + height - level,
                },
                { fill: change.color, opacity: 0.7 }
              )
            )
          );
        }
      }
      found.push(points.length > 1 ? line(points, pen) : '');
    } else if (signal.kind === 'concise') {
      for (const [i, change] of changes.entries()) {
        if (change.state === undefined) {
          continue;
        }
        const [a, b] = [x(change.time), x(until(i))];
        const cut = Math.min(8, (b - a) / 3);
        const [high, low] = [middle - 15, middle + 15];
        const words = layText(change.state, { size: 12.5, limit: Math.max(30, b - a - 14) });
        const fill = change.color ?? (theme.series ? blend(color, theme.paper, 0.16) : theme.node);
        found.push(
          mark(
            change.line,
            shape(
              [
                [a, middle],
                [a + cut, high],
                [b - cut, high],
                [b, middle],
                [b - cut, low],
                [a + cut, low],
              ],
              { fill, stroke: color }
            ) + drawText(words, (a + b) / 2, middle - words.height / 2, textOn(change.color, theme))
          )
        );
      }
    } else if (signal.kind === 'clock') {
      const period =
        signal.period && signal.period > 0 ? Math.max(signal.period, total / 200) : span / 8;
      const points: Point[] = [];
      for (let time = first; time < first + total; time += period) {
        const [a, b, c] = [time, time + period / 2, time + period].map((at) =>
          Math.min(right, x(at))
        );
        points.push(
          [a, rowTop + 10],
          [b, rowTop + 10],
          [b, rowTop + height - 8],
          [c, rowTop + height - 8]
        );
      }
      found.push(line(points, pen));
    } else if (signal.kind === 'binary') {
      const points: Point[] = [];
      for (const [name, isUp] of signal.states.map((state): [string, boolean] => [
        state,
        isHigh(state),
      ])) {
        const words = small(name);
        found.push(
          drawText(
            words,
            left - 8,
            (isUp ? rowTop + 10 : rowTop + height - 8) - words.height / 2,
            theme.text,
            { anchor: 'end' }
          )
        );
      }
      for (const [i, change] of changes.entries()) {
        const level = isHigh(change.state) ? rowTop + 10 : rowTop + height - 8;
        points.push([x(change.time), level], [x(until(i)), level]);
      }
      found.push(points.length > 1 ? line(points, pen) : '');
    } else {
      const values = changes.map(({ state }) => Number(state));
      const [low, high] = signal.range ?? [Math.min(0, ...values), Math.max(...values, 1)];
      const level = (value: number) =>
        rowTop + height - 8 - ((value - low) / (high - low || 1)) * (height - 18);
      for (const value of [low, high]) {
        const words = small(String(value));
        found.push(
          drawText(words, left - 8, level(value) - words.height / 2, theme.text, { anchor: 'end' }),
          line(
            [
              [left, level(value)],
              [right, level(value)],
            ],
            { stroke: theme.border, width: 0.4, dash: '2 4' }
          )
        );
      }
      const points = changes.map(({ time }, i): Point => [x(time), level(values[i])]);
      if (points.length > 0) {
        points.push([right, points.at(-1)![1]]);
        found.push(line(points, pen));
      }
    }
    for (const change of changes) {
      if (change.note) {
        const words = small(change.note);
        const area = {
          x: x(change.time) + 4,
          y: rowTop + height + 4,
          width: words.width + 14,
          height: words.height + 4,
        };
        over.push(
          mark(
            change.line,
            rect(area, { fill: theme.soft, stroke: theme.border, width: 0.8 }) +
              drawText(words, area.x + 7, area.y + 2, theme.text, { anchor: 'start' })
          )
        );
      }
    }
    parts.push(mark(signal.line, found.join('')));
    if (s > 0) {
      parts.push(
        line(
          [
            [0, rowTop - 10],
            [right, rowTop - 10],
          ],
          { stroke: theme.border, width: 0.8 }
        )
      );
    }
  }
  for (const { id, from, to, text, line: number } of timing.spans) {
    const { top: rowTop, height, signal } = rows.get(id)!;
    const level = rowTop + height + 14 + (signal.changes.some(({ note }) => note) ? 24 : 0);
    const [a, b] = [x(from), x(to)];
    const words = small(text);
    over.push(
      mark(
        number,
        line(
          [
            [a, level - 8],
            [a, level + 5],
          ],
          { stroke: theme.ink, width: 0.8 }
        ) +
          line(
            [
              [b, level - 8],
              [b, level + 5],
            ],
            { stroke: theme.ink, width: 0.8 }
          ) +
          line(
            [
              [a, level],
              [b, level],
            ],
            { stroke: theme.ink }
          ) +
          arrowHead([a, level], [b, level], theme.ink) +
          arrowHead([b, level], [a, level], theme.ink) +
          drawText(words, (a + b) / 2, level - words.height / 2, theme.text, { halo: theme.paper })
      )
    );
  }
  for (const { from, to, start, end, text, line: number } of timing.messages) {
    const a: Point = [x(start), levelOf(from, start)];
    const b: Point = [x(end), levelOf(to, end)];
    const words = small(text);
    over.push(
      mark(
        number,
        line([a, b], { stroke: theme.ink, dash: '5 3' }) +
          arrowHead(a, b, theme.ink, true) +
          drawText(words, (a[0] + b[0]) / 2 + 8, (a[1] + b[1]) / 2 - words.height / 2, theme.text, {
            anchor: 'start',
            halo: theme.paper,
          })
      )
    );
  }
  let end = bottom;
  parts.push(
    rect({ x: 0, y: top, width: right, height: bottom - top }, { stroke: theme.border }),
    line(
      [
        [nameWidth, top],
        [nameWidth, bottom],
      ],
      { stroke: theme.border, width: 0.8 }
    )
  );
  if (timing.hasTimes) {
    let used = Number.NEGATIVE_INFINITY;
    for (const time of times) {
      const words = small(timing.times.get(time)!);
      const at = x(time);
      back.push(
        line(
          [
            [at, top],
            [at, bottom + 5],
          ],
          { stroke: theme.border, width: 0.4, dash: '3 4' }
        )
      );
      if (at - words.width / 2 > used + 4) {
        parts.push(drawText(words, at, bottom + 6, theme.text));
        used = at + words.width / 2;
      }
    }
    end += 24;
  }
  return page(
    back.join('') + parts.join('') + over.join(''),
    { x: 0, y: 0, width: right, height: end },
    frame,
    theme
  );
};
