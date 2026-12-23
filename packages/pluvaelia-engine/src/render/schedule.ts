import { blend } from '../core/colors.js';
import type { NodeShape } from '../core/flow.js';
import type { Frame } from '../core/frame.js';
import type { Journey, Timeline, Work } from '../diagrams/schedule.js';
import type { Area } from './draw.js';
import {
  arrowHead,
  circle,
  curve,
  heightOf,
  labelBox,
  line,
  mark,
  page,
  rect,
  stack,
  widthOf,
} from './draw.js';
import { seriesColor } from './series.js';
import type { Content } from './svg.js';
import { drawText, layText } from './text.js';
import type { Theme } from './theme.js';
import { textOn } from './theme.js';

const EMPTY: Area = { x: 0, y: 0, width: 40, height: 20 };

/** The color of a section: its own, or a light one of the theme. */
const sectionFill = (index: number | undefined, sections: { color?: string }[], theme: Theme) =>
  index === undefined
    ? theme.node
    : (sections[index].color ??
      (theme.series ? blend(seriesColor(theme, index), theme.paper, 0.22) : theme.node));

export const drawTimeline = (
  { periods, sections, direction }: Timeline,
  frame: Frame,
  theme: Theme
): Content => {
  if (periods.length === 0) {
    return page('', EMPTY, frame, theme);
  }
  const isAcross = direction === 'LR';
  const names = periods.map(({ text }) => layText(text, { bold: true, limit: 150 }));
  const events = periods.map((period) =>
    period.events.map((text) => layText(text, { size: 13, limit: isAcross ? 138 : 300 }))
  );
  const fillOf = (i: number) =>
    periods[i].color ?? sectionFill(periods[i].section, sections, theme);
  const parts: string[] = [];
  const pen = { stroke: theme.border };
  if (!isAcross) {
    const width = widthOf(names) + 28;
    const labels = sections.map(({ text }) => layText(text, { bold: true, limit: 130 }));
    const left = sections.length > 0 ? widthOf(labels) + 34 : 0;
    const wide = widthOf(events.flat()) + 24;
    const axis = left + width + 26;
    let y = 0;
    let begin = 0;
    for (const [i, period] of periods.entries()) {
      const height = Math.max(names[i].height + 16, heightOf(events[i], 12) + 12);
      const middle = y + (names[i].height + 16) / 2;
      parts.push(
        mark(
          period.line,
          labelBox({ x: left, y, width, height: names[i].height + 16 }, [names[i]], theme, {
            color: fillOf(i),
            round: 4,
          }) +
            line(
              [
                [left + width, middle],
                [axis, middle],
              ],
              pen
            ) +
            circle(axis, middle, 5, { fill: theme.ink })
        )
      );
      let at = y;
      for (const block of events[i]) {
        parts.push(
          mark(
            period.line,
            labelBox(
              { x: axis + 26, y: at, width: wide, height: block.height + 12 },
              [block],
              theme,
              { round: 4, fill: theme.paper }
            )
          ),
          line(
            [
              [axis + 5, middle],
              [axis + 26, middle],
            ],
            { ...pen, dash: '3 3' }
          )
        );
        at += block.height + 24;
      }
      const isLast = periods[i + 1]?.section !== period.section;
      if (isLast && period.section !== undefined) {
        const area = { x: 0, y: begin, width: left - 18, height: y + height - begin };
        const label = labels[period.section];
        parts.push(
          mark(
            sections[period.section].line,
            labelBox(area, [label], theme, { color: fillOf(i), round: 4 })
          )
        );
      }
      y += height + 18;
      if (isLast) {
        begin = y;
      }
    }
    const end = y - 4;
    parts.unshift(
      line(
        [
          [axis, 0],
          [axis, end],
        ],
        { stroke: theme.ink, width: 2 }
      ),
      arrowHead([axis, 0], [axis, end], theme.ink, true)
    );
    return page(
      parts.join(''),
      { x: 0, y: 0, width: axis + 26 + (wide > 24 ? wide : 0), height: end },
      frame,
      theme
    );
  }
  const GAP = 14;
  const width = Math.max(100, widthOf(names) + 24, widthOf(events.flat()) + 22);
  const labels = sections.map((section, s) => {
    const count = periods.filter((period) => period.section === s).length;
    return layText(section.text, {
      bold: true,
      limit: Math.max(width, count * (width + GAP) - GAP) - 16,
    });
  });
  const head = sections.length > 0 ? Math.max(...labels.map(({ height }) => height)) + 16 : 0;
  const nameTop = head ? head + 12 : 0;
  const nameHeight = Math.max(...names.map(({ height }) => height)) + 18;
  const axis = nameTop + nameHeight + 24;
  let deepest = axis + 10;
  let first = 0;
  for (const [i, period] of periods.entries()) {
    const x = i * (width + GAP);
    const center = x + width / 2;
    let y = axis + 26;
    const cards: string[] = [];
    for (const block of events[i]) {
      cards.push(
        labelBox({ x, y, width, height: block.height + 14 }, [block], theme, {
          round: 4,
          fill: theme.paper,
        })
      );
      y += block.height + 24;
    }
    deepest = Math.max(deepest, y - 10);
    parts.push(
      mark(
        period.line,
        line(
          [
            [center, nameTop + nameHeight],
            [center, events[i].length > 0 ? y - 20 : axis],
          ],
          { ...pen, dash: '3 3' }
        ) +
          labelBox({ x, y: nameTop, width, height: nameHeight }, [names[i]], theme, {
            color: fillOf(i),
            round: 4,
          }) +
          circle(center, axis, 5.5, { fill: theme.ink }) +
          cards.join('')
      )
    );
    if (periods[i + 1]?.section !== period.section) {
      if (period.section !== undefined) {
        const area = {
          x: first * (width + GAP),
          y: 0,
          width: x + width - first * (width + GAP),
          height: head,
        };
        parts.push(
          mark(
            sections[period.section].line,
            labelBox(area, [labels[period.section]], theme, { color: fillOf(i), round: 4 })
          )
        );
      }
      first = i + 1;
    }
  }
  const end = periods.length * (width + GAP) + 4;
  parts.unshift(
    line(
      [
        [0, axis],
        [end, axis],
      ],
      { stroke: theme.ink, width: 2 }
    ),
    arrowHead([0, axis], [end, axis], theme.ink, true)
  );
  return page(parts.join(''), { x: 0, y: 0, width: end, height: deepest }, frame, theme);
};

/** Steps of a person, with a face as high as the step feels good. */
export const drawJourney = ({ sections, steps }: Journey, frame: Frame, theme: Theme): Content => {
  if (steps.length === 0) {
    return page('', EMPTY, frame, theme);
  }
  const GAP = 12;
  const names = steps.map(({ text }) => layText(text, { size: 13, limit: 124 }));
  const width = Math.max(96, widthOf(names) + 18);
  const people = [...new Set(steps.flatMap((step) => step.people))];
  const colors = new Map(people.map((name, i) => [name, seriesColor(theme, i)]));
  const parts: string[] = [];
  const left = 34;
  let top = 0;
  if (people.length > 0) {
    let x = left;
    for (const name of people) {
      const words = layText(name, { size: 12.5 });
      parts.push(
        circle(x + 6, 9, 6, { fill: colors.get(name) }),
        drawText(words, x + 18, 9 - words.height / 2, theme.text, { anchor: 'start' })
      );
      x += words.width + 40;
    }
    top = 32;
  }
  const labels = sections.map(({ text }, s) => {
    const count = steps.filter(({ section }) => section === s).length;
    return layText(text, { bold: true, limit: Math.max(1, count) * (width + GAP) - GAP - 12 });
  });
  const head = sections.length > 0 ? Math.max(...labels.map(({ height }) => height)) + 14 : 0;
  const stepTop = top + (head ? head + 10 : 0);
  const stepHeight =
    Math.max(...names.map(({ height }) => height)) + 18 + (people.length > 0 ? 20 : 0);
  const chart = stepTop + stepHeight + 26;
  const RISE = 34;
  const levelOf = (score: number) => chart + (5 - score) * RISE;
  const end = left + steps.length * (width + GAP);
  for (let score = 1; score <= 5; score++) {
    const words = layText(String(score), { size: 12 });
    parts.push(
      line(
        [
          [left, levelOf(score)],
          [end - GAP, levelOf(score)],
        ],
        { stroke: theme.border, width: 0.6, dash: '2 5' }
      ),
      drawText(words, left - 12, levelOf(score) - words.height / 2, theme.text, { anchor: 'end' })
    );
  }
  const centers = steps.map((step, i): [number, number] => [
    left + i * (width + GAP) + width / 2,
    levelOf(step.score),
  ]);
  parts.push(line(centers, { stroke: theme.ink, width: 1.8 }));
  let first = 0;
  for (const [i, step] of steps.entries()) {
    const x = left + i * (width + GAP);
    const fill = step.color ?? sectionFill(step.section, sections, theme);
    const ink = textOn(
      step.color ?? (step.section === undefined ? undefined : sections[step.section].color),
      theme
    );
    const area = { x, y: stepTop, width, height: stepHeight };
    const [cx, cy] = centers[i];
    const mouth = (step.score - 3) * 3.2;
    const start = cx - ((step.people.length - 1) * 16) / 2;
    parts.push(
      mark(
        step.line,
        rect(area, { fill, stroke: theme.border, round: 4 }) +
          drawText(names[i], cx, stepTop + 8, ink) +
          step.people
            .map((name, p) =>
              circle(start + p * 16, stepTop + stepHeight - 13, 5.5, {
                fill: colors.get(name),
                stroke: theme.paper,
                width: 1,
              })
            )
            .join('') +
          line(
            [
              [cx, stepTop + stepHeight],
              [cx, cy - 14],
            ],
            { stroke: theme.border, width: 0.8, dash: '3 4' }
          ) +
          circle(cx, cy, 14, { fill: theme.paper, stroke: theme.ink, width: 1.5 }) +
          circle(cx - 5, cy - 3.5, 1.7, { fill: theme.ink }) +
          circle(cx + 5, cy - 3.5, 1.7, { fill: theme.ink }) +
          curve(
            `M${(cx - 6).toFixed(2)} ${(cy + 5 - mouth / 3).toFixed(2)}q6 ${mouth.toFixed(2)} 12 0`,
            { stroke: theme.ink, width: 1.5 }
          )
      )
    );
    if (steps[i + 1]?.section !== step.section) {
      if (step.section !== undefined) {
        const own = {
          x: left + first * (width + GAP),
          y: top,
          width: x + width - left - first * (width + GAP),
          height: head,
        };
        parts.push(
          mark(
            sections[step.section].line,
            labelBox(own, [labels[step.section]], theme, {
              color: sectionFill(step.section, sections, theme),
              round: 4,
            })
          )
        );
      }
      first = i + 1;
    }
  }
  return page(
    parts.join(''),
    { x: 0, y: 0, width: end - GAP, height: levelOf(1) + 18 },
    frame,
    theme
  );
};

const plain = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

/** A task of a PERT chart: early dates above its name, late dates and slack below. */
export const workShape = (work: Work, isCritical: boolean, unit?: string): NodeShape => {
  const name = layText(work.label, { bold: true, limit: 170 });
  const who = layText(work.who.join(', '), { size: 11.5 });
  const small = (value: number) => layText(plain.format(value), { size: 12.5 });
  const slack = work.late[0] - work.early[0];
  const above = [
    small(work.early[0]),
    layText(`${plain.format(work.length)}${unit ? ` ${unit}` : ''}`, { size: 12.5 }),
    small(work.early[1]),
  ];
  const below = [
    small(work.late[0]),
    layText(plain.format(Math.abs(slack)), { size: 12.5, bold: isCritical }),
    small(work.late[1]),
  ];
  const cell = Math.max(38, widthOf([...above, ...below]) + 14);
  const width = Math.max(cell * 3, name.width + 26);
  const ROW = 24;
  const middle = name.height + 16 + (who.width > 0 ? who.height : 0);
  const height = ROW * 2 + middle;
  return {
    width,
    height,
    draw: (x, y, theme) => {
      const [left, top] = [x - width / 2, y - height / 2];
      const third = width / 3;
      const pen = { stroke: theme.border, width: 1 };
      const row = (blocks: typeof above, at: number) =>
        blocks
          .map((block, i) =>
            drawText(block, left + third * (i + 0.5), at + (ROW - block.height) / 2, theme.text)
          )
          .join('');
      const words = who.width > 0 ? [name, who] : [name];
      return (
        rect({ x: left, y: top, width, height }, { fill: theme.paper }) +
        rect(
          { x: left, y: top + ROW, width, height: middle },
          { fill: work.color ?? theme.node, ...pen }
        ) +
        [1, 2]
          .map(
            (i) =>
              line(
                [
                  [left + third * i, top],
                  [left + third * i, top + ROW],
                ],
                pen
              ) +
              line(
                [
                  [left + third * i, top + height - ROW],
                  [left + third * i, top + height],
                ],
                pen
              )
          )
          .join('') +
        rect(
          { x: left, y: top, width, height },
          { stroke: theme.border, width: isCritical ? 2.6 : 1.25 }
        ) +
        row(above, top) +
        row(below, top + height - ROW) +
        stack(words, x, y - heightOf(words) / 2, textOn(work.color, theme))
      );
    },
  };
};
