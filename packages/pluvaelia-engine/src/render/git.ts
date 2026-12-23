import type { Frame } from '../core/frame.js';
import { isDark } from '../core/colors.js';
import type { Commit, GitGraph } from '../diagrams/git.js';
import type { Area, Point } from './draw.js';
import { circle, curve, line, mark, page, rect, shape } from './draw.js';
import { seriesColor } from './series.js';
import type { Content } from './svg.js';
import { drawText, layText } from './text.js';
import type { Theme } from './theme.js';

const LIMIT = 104;

/** Commits in their order, with one line for every branch. */
export const drawGit = (
  { commits, branches, direction }: GitGraph,
  frame: Frame,
  theme: Theme
): Content => {
  const isAcross = direction === 'LR';
  const words = commits.map(({ text }) =>
    layText(text, { size: 12, limit: isAcross ? LIMIT : 260 })
  );
  const tags = commits.map(({ tag }) =>
    tag ? layText(tag, { size: 11.5, bold: true, limit: 160 }) : undefined
  );
  const names = branches.map(({ name }) => layText(name, { size: 13, bold: true, limit: 170 }));
  const colors = new Map(
    branches.map(({ name, color }, i) => [name, color ?? seriesColor(theme, i)])
  );
  const deepest = Math.max(0, ...words.map(({ height, width }) => (width > 0 ? height : 0)));
  const step = isAcross
    ? Math.max(
        54,
        ...words.map(({ width }) => width + 14),
        ...tags.map((tag) => (tag?.width ?? 0) + 30)
      )
    : Math.max(46, deepest + 20);
  const laneSize = isAcross ? 44 + deepest + 22 : 46;
  const nameWidth = Math.max(...names.map(({ width }) => width)) + 22;
  const start = isAcross ? nameWidth + 40 : 58;
  const laneAt = (name: string) => branches.findIndex((branch) => branch.name === name) * laneSize;
  const laneStart = isAcross ? 14 : Math.max(20, nameWidth / 2);
  // Names of upright branches need as much room as they are wide.
  const size = isAcross ? laneSize : Math.max(laneSize, nameWidth + 10);
  const at = (commit: Commit): Point => {
    const along = start + commits.indexOf(commit) * step;
    const across = laneStart + (laneAt(commit.branch) / laneSize) * size;
    return isAcross ? [along, across] : [across, along];
  };
  const parts: string[] = [];
  const lines: string[] = [];
  const areas: Area[] = [];
  const end = start + Math.max(0, commits.length - 1) * step + 24;
  const lanes = laneStart + (branches.length - 1) * size;
  for (const [b, { name, line: number }] of branches.entries()) {
    const across = laneStart + b * size;
    const color = colors.get(name)!;
    const [from, to]: Point[] = isAcross
      ? [
          [nameWidth, across],
          [end, across],
        ]
      : [
          [across, 28],
          [across, end],
        ];
    lines.push(line([from, to], { stroke: theme.border, width: 0.8, dash: '2 5' }));
    const area = isAcross
      ? { x: 0, y: across - 13, width: names[b].width + 18, height: 26 }
      : { x: across - names[b].width / 2 - 9, y: 0, width: names[b].width + 18, height: 26 };
    areas.push(area);
    parts.push(
      mark(
        number,
        rect(area, { fill: color, round: 5 }) +
          drawText(
            names[b],
            area.x + area.width / 2,
            area.y + 13 - names[b].height / 2,
            isDark(color) ? '#ffffff' : '#111111'
          )
      )
    );
  }
  for (const commit of commits) {
    const [x, y] = at(commit);
    for (const [p, parent] of commit.parents.entries()) {
      const [px, py] = at(parent);
      const color = colors.get(
        p > 0 || commit.branch === parent.branch ? parent.branch : commit.branch
      )!;
      const pen = { stroke: color, width: 3 };
      if (isAcross ? y === py : x === px) {
        lines.push(
          line(
            [
              [px, py],
              [x, y],
            ],
            pen
          )
        );
        continue;
      }
      // A new branch leaves at once, and a merge comes in at the end.
      const isMerge = p > 0;
      const r = 12;
      const [sx, sy] = [Math.sign(x - px), Math.sign(y - py)];
      const goesAlong = isAcross ? isMerge : !isMerge;
      lines.push(
        curve(
          goesAlong
            ? `M${px} ${py}H${x - sx * r}q${sx * r} 0 ${sx * r} ${sy * r}V${y}`
            : `M${px} ${py}V${y - sy * r}q0 ${sy * r} ${sx * r} ${sy * r}H${x}`,
          pen
        )
      );
    }
    if (commit.source && commit.kind === 'pick') {
      lines.push(line([at(commit.source), [x, y]], { stroke: theme.ink, width: 1, dash: '3 3' }));
    }
  }
  for (const [i, commit] of commits.entries()) {
    const [x, y] = at(commit);
    const color = commit.color ?? colors.get(commit.branch)!;
    const found: string[] = [];
    if (commit.kind === 'merge') {
      found.push(
        circle(x, y, 9.5, { fill: color }),
        circle(x, y, 6, { fill: theme.paper }),
        circle(x, y, 3.2, { fill: color })
      );
    } else if (commit.kind === 'pick') {
      found.push(
        circle(x, y, 9.5, { fill: theme.paper, stroke: color, width: 3 }),
        circle(x, y, 3, { fill: color })
      );
    } else {
      found.push(
        circle(x, y, 9.5, { fill: color, stroke: commit.color ? theme.ink : undefined, width: 2 })
      );
      if (commit.kind === 'revert') {
        const cross = { stroke: isDark(color) ? '#ffffff' : '#111111', width: 2 };
        found.push(
          line(
            [
              [x - 4, y - 4],
              [x + 4, y + 4],
            ],
            cross
          ),
          line(
            [
              [x - 4, y + 4],
              [x + 4, y - 4],
            ],
            cross
          )
        );
      }
    }
    const text = words[i];
    const right = lanes + 26;
    if (text.width > 0) {
      const area = isAcross
        ? { x: x - text.width / 2, y: y + 13, ...{ width: text.width, height: text.height } }
        : { x: right, y: y - text.height / 2, width: text.width, height: text.height };
      areas.push(area);
      found.push(
        isAcross
          ? drawText(text, x, area.y, theme.text, { halo: theme.paper })
          : drawText(text, right, area.y, theme.text, { anchor: 'start', halo: theme.paper })
      );
    }
    const tag = tags[i];
    if (tag) {
      const left = isAcross
        ? x - tag.width / 2 - 10
        : right + (text.width > 0 ? text.width + 12 : 0);
      const top = isAcross ? y - 14 - 22 : y - 11;
      const area = { x: left, y: top, width: tag.width + 20, height: 21 };
      areas.push(area);
      found.push(
        shape(
          [
            [left, top + 10.5],
            [left + 8, top],
            [left + area.width, top],
            [left + area.width, top + 21],
            [left + 8, top + 21],
          ],
          { fill: theme.soft, stroke: theme.border, width: 1 }
        ),
        drawText(tag, left + 12, top + 10.5 - tag.height / 2, theme.text, { anchor: 'start' })
      );
    }
    areas.push({ x: x - 12, y: y - 12, width: 24, height: 24 });
    parts.push(mark(commit.line, found.join('')));
  }
  const x1 = Math.min(...areas.map((area) => area.x));
  const y1 = Math.min(...areas.map((area) => area.y));
  const area = {
    x: x1,
    y: y1,
    width: Math.max(...areas.map((one) => one.x + one.width)) - x1,
    height: Math.max(...areas.map((one) => one.y + one.height)) - y1,
  };
  return page(lines.join('') + parts.join(''), area, frame, theme);
};
