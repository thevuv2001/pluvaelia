/* cspell:disable */
import type { Frame } from '../core/frame.js';
import type { Rail } from '../core/rails.js';
import type { Track } from '../diagrams/rails.js';
import { circle, curve, line, mark, page, rect } from './draw.js';
import type { Content } from './svg.js';
import { drawText, layText } from './text.js';
import type { Theme } from './theme.js';

/** A piece of track. The rails run at height 0, `up` and `down` tell what it needs there. */
interface Section {
  width: number;
  up: number;
  down: number;
  draw: (x: number, y: number) => string;
}

const R = 10;
const GAP = 14;

const sectionOf = (rail: Rail, theme: Theme): Section => {
  const pen = { stroke: theme.ink, width: 1.4 };
  const go = (x1: number, x2: number, y: number) =>
    x2 - x1 > 0.1
      ? line(
          [
            [x1, y],
            [x2, y],
          ],
          pen
        )
      : '';
  switch (rail.type) {
    case 'word':
    case 'name':
    case 'remark': {
      // A space would be an empty box.
      const text = rail.text.trim() ? rail.text : '␣'.repeat(Math.max(1, rail.text.length));
      const words = layText(text, { size: 13, isPlain: true, limit: 400 });
      const width = words.width + 24;
      const half = words.height / 2 + 6;
      return {
        width,
        up: half,
        down: half,
        draw: (x, y) =>
          rect(
            { x, y: y - half, width, height: half * 2 },
            {
              fill: rail.type === 'word' ? theme.node : theme.soft,
              stroke: theme.border,
              round: rail.type === 'word' ? half : 0,
              dash: rail.type === 'remark' ? '4 3' : undefined,
            }
          ) + drawText(words, x + width / 2, y - words.height / 2, theme.text),
      };
    }
    case 'row': {
      const parts = rail.parts.map((part) => sectionOf(part, theme));
      if (parts.length === 0) {
        return { width: 20, up: 4, down: 4, draw: (x, y) => go(x, x + 20, y) };
      }
      return {
        width: parts.reduce((sum, { width }) => sum + width + GAP, -GAP),
        up: Math.max(...parts.map(({ up }) => up)),
        down: Math.max(...parts.map(({ down }) => down)),
        draw: (x, y) => {
          let at = x;
          return parts
            .map((part, i) => {
              const drawn = (i > 0 ? go(at - GAP, at, y) : '') + part.draw(at, y);
              at += part.width + GAP;
              return drawn;
            })
            .join('');
        },
      };
    }
    case 'choice': {
      const parts = rail.parts.map((part) => sectionOf(part, theme));
      const inner = Math.max(...parts.map(({ width }) => width));
      const rows = [0];
      for (const [i, part] of parts.entries()) {
        if (i > 0) {
          rows.push(rows[i - 1] + Math.max(2 * R, parts[i - 1].down + part.up + 10));
        }
      }
      const width = inner + 4 * R;
      return {
        width,
        up: parts[0].up,
        down: rows.at(-1)! + parts.at(-1)!.down,
        draw: (x, y) =>
          parts
            .map((part, i) => {
              const level = y + rows[i];
              const start = x + 2 * R;
              const drawn = part.draw(start, level) + go(start + part.width, start + inner, level);
              if (i === 0) {
                return go(x, start, y) + drawn + go(start + inner, x + width, y);
              }
              const down = rows[i] - 2 * R;
              return (
                curve(`M${x} ${y}q${R} 0 ${R} ${R}v${down}q0 ${R} ${R} ${R}`, pen) +
                drawn +
                curve(
                  `M${start + inner} ${level}q${R} 0 ${R} ${-R}v${-down}q0 ${-R} ${R} ${-R}`,
                  pen
                )
              );
            })
            .join(''),
      };
    }
    case 'maybe': {
      const part = sectionOf(rail.part, theme);
      const rise = part.up + 10;
      const width = part.width + 4 * R;
      return {
        width,
        up: rise + 2,
        down: part.down,
        draw: (x, y) =>
          go(x, x + 2 * R, y) +
          part.draw(x + 2 * R, y) +
          go(x + 2 * R + part.width, x + width, y) +
          curve(
            `M${x} ${y}q${R} 0 ${R} ${-R}v${2 * R - rise}q0 ${-R} ${R} ${-R}h${part.width}q${R} 0 ${R} ${R}v${rise - 2 * R}q0 ${R} ${R} ${R}`,
            pen
          ),
      };
    }
    case 'loop': {
      const part = sectionOf(rail.part, theme);
      const { min, max } = rail;
      const isAny = max === Infinity && min < 2;
      const text = isAny
        ? ''
        : max === Infinity
          ? `at least ${min} times`
          : min === max
            ? `${min} times`
            : `${min} to ${max} times`;
      const words = layText(text, { size: 11.5 });
      const drop = part.down + 10;
      const inner = Math.max(part.width, words.width + 4);
      const width = inner + 4 * R;
      const loop: Section = {
        width,
        up: part.up,
        down: drop + (text ? words.height + 3 : 2),
        draw: (x, y) => {
          const start = x + 2 * R;
          const inset = (inner - part.width) / 2;
          const middle = start + inner / 2;
          const low = y + drop;
          return (
            go(x, start + inset, y) +
            part.draw(start + inset, y) +
            go(start + inset + part.width, x + width, y) +
            curve(
              `M${start + inner} ${y}q${R} 0 ${R} ${R}v${drop - 2 * R}q0 ${R} ${-R} ${R}h${-inner}q${-R} 0 ${-R} ${-R}v${2 * R - drop}q0 ${-R} ${R} ${-R}`,
              pen
            ) +
            line(
              [
                [middle + 4, low - 4.5],
                [middle - 3, low],
                [middle + 4, low + 4.5],
              ],
              pen
            ) +
            (text ? drawText(words, middle, low + 4, theme.text) : '')
          );
        },
      };
      if (min > 0) {
        return loop;
      }
      // Nothing at all is fine too: a track goes around the loop.
      const rise = loop.up + 10;
      return {
        width: width + 2 * R,
        up: rise + 2,
        down: loop.down,
        draw: (x, y) =>
          go(x, x + R, y) +
          loop.draw(x + R, y) +
          go(x + R + width, x + width + 2 * R, y) +
          curve(
            `M${x} ${y}q${R} 0 ${R} ${-R}v${2 * R - rise}q0 ${-R} ${R} ${-R}h${width - 2 * R}q${R} 0 ${R} ${R}v${rise - 2 * R}q0 ${R} ${R} ${R}`,
            pen
          ),
      };
    }
  }
};

/** Rules as tracks: what can be read along them from left to right is right. */
export const drawRails = (tracks: Track[], frame: Frame, theme: Theme): Content => {
  if (tracks.length === 0) {
    return page('', { x: 0, y: 0, width: 40, height: 20 }, frame, theme);
  }
  let y = 0;
  let width = 0;
  const parts: string[] = [];
  const pen = { stroke: theme.ink, width: 1.4 };
  for (const { name, rail, line: number } of tracks) {
    const words = layText(name, { size: 14, bold: true });
    const section = sectionOf(rail, theme);
    if (name) {
      parts.push(mark(number, drawText(words, 0, y, theme.text, { anchor: 'start' })));
      y += words.height + 10;
    }
    const level = y + Math.max(section.up, 8);
    const end = 34 + section.width + 28;
    parts.push(
      mark(
        number,
        circle(6, level, 5, { fill: theme.ink }) +
          line(
            [
              [6, level],
              [34, level],
            ],
            pen
          ) +
          section.draw(34, level) +
          line(
            [
              [34 + section.width, level],
              [end - 6, level],
            ],
            pen
          ) +
          circle(end, level, 6, { fill: theme.paper, stroke: theme.ink, width: 1.4 }) +
          circle(end, level, 3, { fill: theme.ink })
      )
    );
    width = Math.max(width, end + 6);
    y = level + Math.max(section.down, 8) + 26;
  }
  return page(parts.join(''), { x: 0, y: 0, width, height: y - 26 }, frame, theme);
};
