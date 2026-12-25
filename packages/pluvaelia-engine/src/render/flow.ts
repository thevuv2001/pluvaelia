import type { Flow, FlowBox } from '../core/flow.js';
import { fansOf } from '../core/flow.js';
import type { Frame } from '../core/frame.js';
import { place } from '../layout/place.js';
import { route } from '../layout/route.js';
import { assignTracks } from '../layout/tracks.js';
import { cutAtBox, drawEnds, drawMarks, placeWords, selfLine, spread } from './links.js';
import { drawNode, inset, measure } from './shapes.js';
import type { Content } from './svg.js';
import { path } from './svg.js';
import type { TextBlock } from './text.js';
import { drawText, layText, round } from './text.js';
import type { Theme } from './theme.js';
import { textOn } from './theme.js';

export interface FlowLook {
  /** `open` as in UML, `solid` as in BPMN. */
  arrow: 'open' | 'solid';
  /** Guards stand in square brackets, as in UML. */
  brackets: boolean;
}

const SPACE = 14;
const HEADER = 42;
const MARGIN = 16;
const GROUP = 13;

/** Middles of cells and channels along one axis. */
interface Axis {
  /** Start of each channel. */
  start: number[];
  lead: number[];
  trail: number[];
  tracks: number[];
  middle: number[];
  size: number;
}

const buildAxis = (sizes: number[], lead: number[], trail: number[], tracks: number[]): Axis => {
  const start: number[] = [];
  const middle: number[] = [];
  let at = 0;
  for (let i = 0; i <= sizes.length; i++) {
    start.push(at);
    at += lead[i] + Math.max(0, tracks[i] - 1) * SPACE + trail[i];
    if (i < sizes.length) {
      middle.push(at + sizes[i] / 2);
      at += sizes[i];
    }
  }
  return { start, lead, trail, tracks, middle, size: at };
};

/** The place of a line: in the middle of a cell, or on its track in a channel. */
const at = (axis: Axis, index: number, track = 0): number =>
  index % 2 === 1
    ? axis.middle[(index - 1) / 2]
    : axis.start[index / 2] + axis.lead[index / 2] + track * SPACE;

export const drawFlow = (
  flow: Flow,
  frame: Frame,
  theme: Theme,
  look: FlowLook = { arrow: 'open', brackets: true }
): Content => {
  const isDown = flow.direction === 'TB';
  const placed = flow.placed ?? place(flow);
  const paths = route(flow, placed);
  const acrossTracks = assignTracks(flow, paths, 0);
  const alongTracks = assignTracks(flow, paths, 1);
  const shapes = flow.nodes.map(measure);

  // Sizes across the flow (columns) and along it (rows).
  const columns = new Array<number>(placed.columns).fill(40);
  const rows = new Array<number>(placed.rows).fill(6);
  const across = shapes.map(({ width, height }) => (isDown ? width : height));
  const along = shapes.map(({ width, height }) => (isDown ? height : width));
  for (const { id, kind } of flow.nodes) {
    if (kind === 'bar') {
      [across[id], along[id]] = [90, 6];
    }
    const outside = shapes[id].outside;
    let [wide, deep] = [across[id], along[id]];
    if (outside) {
      if (isDown) {
        wide = Math.max(wide, 2 * (outside.width + (kind === 'gateway' ? 14 : 30)));
      } else {
        wide += 2 * (outside.height + 6);
        deep = Math.max(deep, outside.width);
      }
    }
    if (placed.span[id][0] === placed.span[id][1]) {
      columns[placed.column[id]] = Math.max(columns[placed.column[id]], wide);
    }
    rows[placed.row[id]] = Math.max(rows[placed.row[id]], deep);
  }

  const labels: (TextBlock | undefined)[] = flow.edges.map(({ label, from }) => {
    if (!label) {
      return undefined;
    }
    const isGuard = look.brackets && flow.nodes[from].kind === 'decision';
    return layText(isGuard ? `[${label}]` : label, { size: 12, bold: isGuard, limit: 160 });
  });

  const counts = (total: number, tracks: Map<number, number>) =>
    Array.from({ length: total + 1 }, (_, i) => tracks.get(2 * i) ?? 0);
  const columnLead = new Array<number>(placed.columns + 1).fill(18);
  const columnTrail = new Array<number>(placed.columns + 1).fill(18);
  const rowLead = new Array<number>(placed.rows + 1).fill(isDown ? 16 : 20);
  const rowTrail = new Array<number>(placed.rows + 1).fill(isDown ? 22 : 24);
  const need = (list: number[], index: number, value: number) => {
    list[index] = Math.max(list[index], value);
  };

  const fans = fansOf(flow);
  /** Ways out that share a rail have their words where they part: before the node they lead to. */
  const isAtEnd = (edge: number) =>
    !flow.isApart && fans.has(flow.edges[edge].from) && paths[edge].length > 2;

  // A line from a node to itself runs around its corner.
  for (const { from, to } of flow.edges) {
    if (from === to && flow.isApart) {
      const words = Math.max(
        0,
        ...labels.map((label, i) =>
          flow.edges[i].to === from && flow.edges[i].from === from ? (label?.width ?? 0) : 0
        )
      );
      need(columnLead, placed.column[from] + 1, isDown ? 44 + words : 60);
      need(rowLead, placed.row[from] + 1, isDown ? 60 : 44 + words);
    }
  }

  // Words on a line stand on one piece of it, so that piece must be long enough for them.
  for (const [i, points] of paths.entries()) {
    const label = labels[i];
    if (!label || points.length < 2) {
      continue;
    }
    const from = isAtEnd(i) ? flow.edges[i].to : flow.edges[i].from;
    const [a, b] = isAtEnd(i) ? points.slice(-2).reverse() : points;
    const isAlong = a[0] === b[0];
    const isUpright = isAlong === isDown;
    const room =
      (isUpright ? label.height + 8 : label.width + 14) +
      (points.length === 2 || isAtEnd(i) ? 12 : 0) +
      (flow.edges[i].ends?.some(Boolean) ? 34 : 0) +
      (flow.edges[i].marks?.some(Boolean) ? 24 : 0);
    const own = isAlong ? along[from] : across[from];
    const cell = isAlong ? rows[placed.row[from]] : columns[placed.column[from]];
    const missing = room - (cell - own) / 2;
    const side = isAlong ? Math.sign(b[1] - a[1]) : Math.sign(b[0] - a[0]);
    const channel = ((isAlong ? a[1] : a[0]) + side) / 2;
    if (isAlong) {
      need(side > 0 ? rowLead : rowTrail, channel, missing);
    } else {
      need(side > 0 ? columnLead : columnTrail, channel, missing);
    }
  }

  // Room for the frames and the names of groups.
  const depth = flow.groups.map((group, g) => {
    // Of two groups around the same nodes, the one opened later stands inside.
    const inside = flow.groups.filter(
      (other, o) =>
        other !== group &&
        other.nodes.length > 0 &&
        other.nodes.every((n) => group.nodes.includes(n)) &&
        (other.nodes.length < group.nodes.length || o > g)
    );
    return inside.length;
  });
  /** The least width of a group, so that its name and the groups inside it fit. */
  const least = flow.groups.map(({ frame: look }) => look?.width ?? 0);
  for (const g of [...flow.groups.keys()].sort((a, b) => depth[a] - depth[b])) {
    for (const [o, { nodes }] of flow.groups.entries()) {
      const isInside = depth[o] < depth[g] && nodes.every((n) => flow.groups[g].nodes.includes(n));
      if (isInside && least[o] > 0 && nodes[0] !== undefined) {
        least[g] = Math.max(least[g], least[o] + 2 * GROUP * (depth[g] - depth[o]));
      }
    }
  }
  /** Room for the names of a group and of all groups inside it. */
  const headOf = (g: number): number => {
    const { nodes, frame: look } = flow.groups[g];
    const top = Math.min(...nodes.map((n) => (isDown ? placed.row[n] : placed.column[n])));
    const inside = flow.groups.flatMap((other, o) =>
      o !== g &&
      depth[o] < depth[g] &&
      other.nodes.length > 0 &&
      other.nodes.every((n) => nodes.includes(n)) &&
      Math.min(...other.nodes.map((n) => (isDown ? placed.row[n] : placed.column[n]))) === top
        ? [headOf(o)]
        : []
    );
    return (look?.head ?? 20) + Math.max(0, ...inside);
  };
  for (const [g, { nodes }] of flow.groups.entries()) {
    if (nodes.length === 0) {
      continue;
    }
    const pad = GROUP * (1 + depth[g]) + 14;
    const head = pad + headOf(g);
    const r = nodes.map((n) => placed.row[n]);
    const c = nodes.map((n) => placed.column[n]);
    need(rowTrail, Math.min(...r), isDown ? head : pad);
    need(rowLead, Math.max(...r) + 1, pad);
    need(columnTrail, Math.min(...c), isDown ? pad : head);
    need(columnLead, Math.max(...c) + 1, pad);
  }
  for (const [g, { nodes }] of flow.groups.entries()) {
    if (least[g] === 0 || nodes.length === 0) {
      continue;
    }
    // A frame is at least as wide as its name.
    const cells = nodes.map((n) => (isDown ? placed.column[n] : placed.row[n]));
    const [first, last] = [Math.min(...cells), Math.max(...cells)];
    const [sizes, lead, trail] = isDown
      ? [columns, columnLead, columnTrail]
      : [rows, rowLead, rowTrail];
    let width = GROUP * (1 + depth[g]) * 2;
    for (let c = first; c <= last; c++) {
      width += sizes[c] + (c > first ? lead[c] + trail[c] : 0);
    }
    if (least[g] > width) {
      trail[first] += (least[g] - width) / 2;
      lead[last + 1] += (least[g] - width) / 2;
    }
  }

  // A lane is at least as wide as its name.
  const hasLanes = flow.lanes.length > 0;
  const laneNames = flow.lanes.map(({ label }) =>
    layText(label, { bold: true, size: 14, limit: 240 })
  );
  const columnCounts = counts(placed.columns, acrossTracks.count);
  const rowCounts = counts(placed.rows, alongTracks.count);
  if (hasLanes) {
    const axis = buildAxis(columns, columnLead, columnTrail, columnCounts);
    for (const [l, name] of laneNames.entries()) {
      const [first, last] = [placed.laneStart[l], placed.laneStart[l + 1]];
      const width =
        axis.middle[last - 1] +
        columns[last - 1] / 2 -
        axis.middle[first] +
        columns[first] / 2 +
        36;
      const missing = Math.max(name.width + 32, 96) - width;
      if (missing > 0) {
        columnTrail[first] += missing / 2;
        columnLead[last] += missing / 2;
      }
    }
  }
  const xAxis = buildAxis(columns, columnLead, columnTrail, columnCounts);
  const yAxis = buildAxis(rows, rowLead, rowTrail, rowCounts);

  // Headers stand before the first row.
  const title = frame.title
    ? layText(frame.title, { bold: true, size: 16, limit: 900 })
    : undefined;
  const above = MARGIN;
  const titleHeight = title ? title.height + 22 : 0;
  const pools = flow.pools.filter(({ id }) =>
    flow.lanes.some((lane) => lane.pool === id && lane.id !== id)
  );
  const laneHeader = hasLanes ? Math.max(HEADER, ...laneNames.map(({ height }) => height + 20)) : 0;
  const poolHeader = pools.length > 0 ? 36 : 0;
  const head = laneHeader + poolHeader;
  const left = MARGIN + (isDown ? 0 : head);
  const top = above + titleHeight + (isDown ? head : 0);
  const bodyWidth = isDown ? xAxis.size : yAxis.size;
  const bodyHeight = isDown ? yAxis.size : xAxis.size;
  const minimum = Math.max(title ? title.width + 40 : 0, 0);
  const spare = Math.max(0, minimum - bodyWidth - (isDown ? 0 : head));

  type Point = [number, number];
  const screen = (a: number, b: number): Point =>
    isDown ? [left + a + spare / 2, top + b] : [left + b, top + a];
  const center = flow.nodes.map(({ id }) =>
    screen(
      (xAxis.middle[placed.span[id][0]] + xAxis.middle[placed.span[id][1]]) / 2,
      yAxis.middle[placed.row[id]]
    )
  );
  for (const { id, kind } of flow.nodes) {
    if (kind === 'bar') {
      const [first, last] = placed.span[id];
      const length = Math.max(90, xAxis.middle[last] - xAxis.middle[first] + 60);
      across[id] = length;
      shapes[id] = isDown ? { width: length, height: 6 } : { width: 6, height: length };
    }
  }

  /** Lines in the coordinates of the screen, cut where they meet the outlines. */
  const lines = paths.map((points, i): Point[] => {
    if (points.length < 2) {
      return [];
    }
    const trackAt = (tracks: (number | undefined)[], corner: number) =>
      tracks[corner] ?? tracks[corner - 1] ?? 0;
    const found = points.map(([x, y], k) =>
      screen(
        at(xAxis, x, x % 2 === 0 ? trackAt(acrossTracks.of[i], k) : 0),
        at(yAxis, y, y % 2 === 0 ? trackAt(alongTracks.of[i], k) : 0)
      )
    );
    const { from, to } = flow.edges[i];
    const cut = (node: number, end: Point, next: Point): Point => {
      const { width, height } = shapes[node].inner ?? shapes[node];
      const { kind } = flow.nodes[node];
      const [dx, dy] = [Math.sign(next[0] - end[0]), Math.sign(next[1] - end[1])];
      const side = dy > 0 ? 0 : dx > 0 ? 1 : dy < 0 ? 2 : 3;
      const reach = (side % 2 === 0 ? height : width) / 2 - inset(kind, side);
      return [end[0] + dx * reach, end[1] + dy * reach];
    };
    const last = found.length - 1;
    const [first, end] = [cut(from, found[0], found[1]), cut(to, found[last], found[last - 1])];
    found[0] = first;
    found[last] = end;
    return found;
  });

  if (flow.isApart) {
    spread(flow, lines, center, shapes);
    for (const [i, { from, to }] of flow.edges.entries()) {
      if (from === to) {
        lines[i] = selfLine(center[from], shapes[from]);
      }
    }
  }

  const groupBoxes = flow.groups.map((group, g): FlowBox | undefined => {
    if (group.nodes.length === 0) {
      return undefined;
    }
    const pad = GROUP * (1 + depth[g]);
    const x1 = Math.min(...group.nodes.map((n) => center[n][0] - shapes[n].width / 2)) - pad;
    const x2 = Math.max(...group.nodes.map((n) => center[n][0] + shapes[n].width / 2)) + pad;
    const y1 =
      Math.min(...group.nodes.map((n) => center[n][1] - shapes[n].height / 2)) - pad - headOf(g);
    const y2 = Math.max(...group.nodes.map((n) => center[n][1] + shapes[n].height / 2)) + pad;
    const spareWidth = Math.max(0, least[g] - (x2 - x1));
    return {
      x: x1 - spareWidth / 2,
      y: y1,
      width: x2 - x1 + spareWidth,
      height: y2 - y1,
    };
  });
  // A line to a frame ends where it meets the frame, not at the node inside.
  for (const [i, { frames }] of flow.edges.entries()) {
    for (const end of [0, 1] as const) {
      const box = groupBoxes[frames?.[end] ?? -1];
      if (box && lines[i].length > 1) {
        const line = end === 0 ? lines[i] : [...lines[i]].reverse();
        const cut = cutAtBox(line, box);
        const tab = flow.groups[frames![end]!].frame?.tab;
        if (tab && cut[0][1] === box.y && cut[0][0] > box.x + tab.width) {
          cut[0] = [cut[0][0], box.y + tab.height];
        }
        lines[i] = end === 0 ? cut : cut.reverse();
      }
    }
  }

  const body: string[] = [];
  const frameLine = `fill="none" stroke="${theme.border}" stroke-width="1.25"`;
  const boxLeft = MARGIN;
  const boxTop = above;
  const boxWidth = left - MARGIN + bodyWidth + spare;
  const boxHeight = top - above + bodyHeight;

  if (title) {
    body.push(drawText(title, boxLeft + boxWidth / 2, above + 11, theme.text));
  }
  if (hasLanes) {
    const border = (l: number) => {
      if (l === 0) {
        return isDown ? boxLeft : boxTop + titleHeight;
      }
      if (l === flow.lanes.length) {
        return isDown ? boxLeft + boxWidth : boxTop + boxHeight;
      }
      const channel = placed.laneStart[l];
      const edge =
        xAxis.start[channel + 0] +
        xAxis.lead[channel] +
        Math.max(0, xAxis.tracks[channel] - 1) * SPACE;
      const point = screen(edge + (xAxis.tracks[channel] ? xAxis.trail[channel] / 2 : 0), 0);
      return isDown ? point[0] : point[1];
    };
    const band = (l1: number, l2: number, offset: number, size: number, fill: string) =>
      isDown
        ? `<rect x="${round(border(l1))}" y="${round(boxTop + titleHeight + offset)}" width="${round(border(l2) - border(l1))}" height="${round(size)}" fill="${fill}"/>`
        : `<rect x="${round(boxLeft + offset)}" y="${round(border(l1))}" width="${round(size)}" height="${round(border(l2) - border(l1))}" fill="${fill}"/>`;
    const name = (
      text: TextBlock,
      l1: number,
      l2: number,
      offset: number,
      size: number,
      color: string
    ) => {
      const middle = (border(l1) + border(l2)) / 2;
      if (isDown) {
        return drawText(
          text,
          middle,
          boxTop + titleHeight + offset + (size - text.height) / 2,
          color
        );
      }
      const x = boxLeft + offset + size / 2;
      return `<g transform="rotate(-90 ${round(x)} ${round(middle)})">${drawText(text, x, middle - text.height / 2, color)}</g>`;
    };
    const cuts: string[] = [];
    for (const [l, lane] of flow.lanes.entries()) {
      body.push(band(l, l + 1, poolHeader, laneHeader, lane.color ?? theme.soft));
      body.push(name(laneNames[l], l, l + 1, poolHeader, laneHeader, textOn(lane.color, theme)));
      if (l > 0) {
        const isPoolEdge = lane.pool !== flow.lanes[l - 1].pool;
        const from = isPoolEdge ? 0 : poolHeader;
        const b = round(border(l));
        cuts.push(
          isDown
            ? `M${b} ${round(boxTop + titleHeight + from)}V${round(boxTop + boxHeight)}`
            : `M${round(boxLeft + from)} ${b}H${round(boxLeft + boxWidth)}`
        );
      }
    }
    for (const pool of pools) {
      const own = flow.lanes.flatMap(({ pool: id }, l) => (id === pool.id ? [l] : []));
      const [first, last] = [own[0], own[own.length - 1] + 1];
      const text = layText(pool.label, { bold: true, size: 14, limit: 400 });
      body.push(band(first, last, 0, poolHeader, pool.color ?? theme.soft));
      body.push(name(text, first, last, 0, poolHeader, textOn(pool.color, theme)));
      const [p1, p2] = [round(border(first)), round(border(last))];
      cuts.push(
        isDown
          ? `M${p1} ${round(boxTop + titleHeight + poolHeader)}H${p2}`
          : `M${round(boxLeft + poolHeader)} ${p1}V${p2}`
      );
    }
    cuts.push(
      isDown
        ? `M${boxLeft} ${round(top)}h${round(boxWidth)}`
        : `M${round(left)} ${round(boxTop + titleHeight)}V${round(boxTop + boxHeight)}`
    );
    if (title) {
      cuts.push(`M${boxLeft} ${round(boxTop + titleHeight)}h${round(boxWidth)}`);
    }
    body.push(`<path ${frameLine} d="${cuts.join('')}"/>`);
    body.push(
      `<rect x="${boxLeft}" y="${round(boxTop)}" width="${round(boxWidth)}" height="${round(boxHeight)}" ${frameLine}/>`
    );
  }

  /** Whether an upright line runs through a box. */
  const isCrossed = (x1: number, x2: number, y1: number, y2: number) =>
    lines.some((points) =>
      points.some(([x, y], i) => {
        const [px, py] = points[i - 1] ?? [x, y];
        return px === x && x > x1 && x < x2 && Math.min(y, py) < y2 && Math.max(y, py) > y1;
      })
    );
  // Outer frames first, so that the inner ones stand on them.
  const byDepth = [...flow.groups.entries()].sort(([a], [b]) => depth[b] - depth[a]);
  for (const [g, group] of byDepth) {
    if (group.nodes.length === 0) {
      continue;
    }
    const box = groupBoxes[g]!;
    if (group.frame) {
      const drawn = group.frame.draw(box, theme);
      body.push(group.line ? `<g data-line="${group.line}">${drawn}</g>` : drawn);
      continue;
    }
    const [x1, x2, y1, y2] = [box.x, box.x + box.width, box.y, box.y + box.height];
    const text = layText(group.label, { size: 12.5, bold: true, limit: 400 });
    const width = Math.max(x2 - x1, text.width + 24);
    body.push(
      `<rect x="${round(x1)}" y="${round(y1)}" width="${round(width)}" height="${round(y2 - y1)}" rx="8" fill="none" stroke="${theme.border}" stroke-width="1.25" stroke-dasharray="5 4"/>`,
      isCrossed(x1 + 8, x1 + 14 + text.width, y1 + 6, y1 + 22)
        ? drawText(text, x1 + width - 11, y1 + 6, theme.text, { anchor: 'end' })
        : drawText(text, x1 + 11, y1 + 6, theme.text, { anchor: 'start' })
    );
  }

  body.push(...drawLines(flow, lines, theme, look));
  /** Sides of a node on which words of a line stand: 1 for the right one, -1 for the left one. */
  const taken = flow.nodes.map(() => new Set<number>());
  for (const [i, label] of labels.entries()) {
    const [a, b] = lines[i];
    if (label && a?.[1] === b[1]) {
      taken[flow.edges[i].from].add(Math.sign(b[0] - a[0]));
    }
  }
  for (const node of flow.nodes) {
    const [x, y] = center[node.id];
    const drawn = drawNode(node, shapes[node.id], x, y, theme, flow.direction, taken[node.id]);
    body.push(`<g data-line="${node.line}">${drawn}</g>`);
  }
  for (const [g, { frame: look }] of byDepth) {
    if (look?.name && groupBoxes[g]) {
      body.push(look.name(groupBoxes[g], theme));
    }
  }
  const spots = flow.isApart
    ? placeWords(
        lines,
        labels,
        flow.nodes.map(({ id }) => ({
          left: center[id][0] - shapes[id].width / 2,
          right: center[id][0] + shapes[id].width / 2,
          top: center[id][1] - shapes[id].height / 2,
          bottom: center[id][1] + shapes[id].height / 2,
        }))
      )
    : [];
  for (const [i, label] of labels.entries()) {
    const [a, b] = lines[i];
    if (!label || !a) {
      continue;
    }
    const spot = spots[i];
    if (spot) {
      const middle = (spot.left + spot.right) / 2;
      body.push(drawText(label, middle, spot.top, theme.text, { halo: theme.paper }));
      continue;
    }
    if (isAtEnd(i)) {
      const [before, end] = lines[i].slice(-2);
      if (before[0] === end[0]) {
        const y = end[1] > before[1] ? end[1] - 12 - label.height : end[1] + 12;
        body.push(
          drawText(label, end[0] + 6, y, theme.text, { anchor: 'start', halo: theme.paper })
        );
      } else {
        const isRight = end[0] > before[0];
        body.push(
          drawText(label, end[0] + (isRight ? -12 : 12), end[1] - label.height - 2, theme.text, {
            anchor: isRight ? 'end' : 'start',
            halo: theme.paper,
          })
        );
      }
      continue;
    }
    if (a[0] === b[0]) {
      const y = b[1] > a[1] ? a[1] + 3 : a[1] - label.height - 3;
      body.push(drawText(label, a[0] + 6, y, theme.text, { anchor: 'start', halo: theme.paper }));
    } else {
      const toRight = b[0] > a[0];
      body.push(
        drawText(label, a[0] + (toRight ? 6 : -6), a[1] - label.height - 2, theme.text, {
          anchor: toRight ? 'start' : 'end',
          halo: theme.paper,
        })
      );
    }
  }

  // Words and frames at the edge may stand outside of the cells.
  const outer = [
    ...spots.filter((spot) => spot !== undefined),
    ...groupBoxes
      .filter((box) => box !== undefined)
      .map(({ x, y, width, height }) => ({
        left: x,
        top: y,
        right: x + width + 10,
        bottom: y + height,
      })),
  ];
  const right = Math.max(boxLeft + boxWidth, ...outer.map((box) => box.right));
  const bottom = Math.max(boxTop + boxHeight, ...outer.map((box) => box.bottom));
  const shift = Math.max(0, ...outer.map((box) => MARGIN - box.left));
  return {
    body:
      shift > 0
        ? `<g transform="translate(${round(shift)} 0)">${body.join('')}</g>`
        : body.join(''),
    width: right + shift + MARGIN,
    height: bottom + MARGIN,
  };
};

/** The part of a line before it runs along one that is drawn already. */
const trim = (points: [number, number][], known: [number, number][][]): [number, number][] => {
  const rest = [...points];
  let joins = known.filter((other) =>
    other.at(-1)!.every((v, i) => Math.abs(v - rest.at(-1)![i]) < 0.1)
  );
  let step = 1;
  while (rest.length > 1 && joins.length > 0) {
    const end = rest.at(-1)!;
    const before = rest.at(-2)!;
    const axis = end[0] === before[0] ? 1 : 0;
    const way = Math.sign(before[axis] - end[axis]);
    joins = joins.filter((other) => {
      const next = other.at(-1 - step);
      return next?.[1 - axis] === end[1 - axis] && Math.sign(next[axis] - end[axis]) === way;
    });
    if (joins.length === 0) {
      break;
    }
    const reach = (points: [number, number][]) => Math.abs(points.at(-1 - step)![axis] - end[axis]);
    const furthest = Math.max(...joins.map(reach));
    const own = Math.abs(before[axis] - end[axis]);
    if (own < furthest - 0.1) {
      rest.pop();
      break;
    }
    if (own > furthest + 0.1) {
      const cut: [number, number] = [...end];
      cut[axis] += way * furthest;
      rest[rest.length - 1] = cut;
      break;
    }
    rest.pop();
    joins = joins.filter((other) => Math.abs(reach(other) - own) < 0.1);
    step++;
  }
  return rest;
};

const drawLines = (
  flow: Flow,
  lines: [number, number][][],
  theme: Theme,
  look: FlowLook
): string[] => {
  // Where a line runs across an upright one, it jumps over it.
  const uprights = lines.flatMap((points, edge) =>
    points.slice(1).flatMap(([x, y], i) => {
      const [px, py] = points[i];
      return px === x ? [{ x, low: Math.min(y, py), high: Math.max(y, py), edge }] : [];
    })
  );
  uprights.sort((a, b) => a.x - b.x);
  /** The first of them to the right of a place. */
  const firstBehind = (x: number) => {
    let [from, to] = [0, uprights.length];
    while (from < to) {
      const middle = (from + to) >> 1;
      if (uprights[middle].x > x) {
        to = middle;
      } else {
        from = middle + 1;
      }
    }
    return from;
  };
  const fans = fansOf(flow);
  const meets = (a: number, b: number) =>
    !flow.isApart &&
    (flow.edges[a].to === flow.edges[b].to ||
      (fans.has(flow.edges[a].from) && flow.edges[a].from === flow.edges[b].from));
  const found: string[] = [];
  // Lines that end at the same place are drawn once where they run together. Twice would look bolder.
  const drawn = new Map<string, [number, number][][]>();
  for (const [i, whole] of lines.entries()) {
    if (whole.length < 2) {
      continue;
    }
    const { style, to } = flow.edges[i];
    const known = drawn.get(`${to} ${style}`) ?? [];
    drawn.set(`${to} ${style}`, known);
    const points = flow.isApart ? whole : trim(whole, known);
    known.push(whole);
    let d = path([points[0]]);
    for (let k = 1; k < points.length; k++) {
      const [x1, y1] = points[k - 1];
      const [x2, y2] = points[k];
      if (y1 === y2) {
        const way = Math.sign(x2 - x1);
        const [low, high] = [Math.min(x1, x2) + 7, Math.max(x1, x2) - 7];
        const hops: typeof uprights = [];
        for (let u = firstBehind(low); u < uprights.length && uprights[u].x < high; u++) {
          const line = uprights[u];
          if (line.edge !== i && line.low + 1 < y1 && line.high - 1 > y1 && !meets(line.edge, i)) {
            hops.push(line);
          }
        }
        let before = Number.NaN;
        for (const { x } of way > 0 ? hops : hops.reverse()) {
          if (Math.abs(x - before) > 10 || Number.isNaN(before)) {
            d += `H${round(x - way * 5)}a5 5 0 0 ${way > 0 ? 1 : 0} ${way * 10} 0`;
            before = x;
          }
        }
        d += `H${round(x2)}`;
      } else {
        d += `V${round(y2)}`;
      }
    }
    const ink = flow.edges[i].color ?? theme.ink;
    const dash =
      style === 'solid' || style === 'link' || style === 'doubleLink'
        ? ''
        : ` stroke-dasharray="${style === 'message' ? '7 4' : '4 4'}"`;
    found.push(
      `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${style === 'doubleLink' ? 4.5 : flow.edges[i].isStrong ? 2.6 : 1.25}"${dash}/>`
    );
    if (style === 'doubleLink') {
      found.push(`<path d="${d}" fill="none" stroke="${theme.paper}" stroke-width="2"/>`);
    }
    if (flow.isApart) {
      const { ends = [undefined, undefined], marks } = flow.edges[i];
      found.push(drawEnds(whole, ends, { ...theme, ink }), drawMarks(whole, marks, theme));
      continue;
    }
    if (style === 'message') {
      const [[sx, sy], [nx, ny]] = whole;
      found.push(
        `<circle cx="${round(sx + Math.sign(nx - sx) * 4)}" cy="${round(sy + Math.sign(ny - sy) * 4)}" r="3.500" fill="${theme.paper}" stroke="${ink}" stroke-width="1.25"/>`
      );
    }
    if (points.length < whole.length || points.at(-1) !== whole.at(-1)) {
      continue;
    }
    const [ex, ey] = points[points.length - 1];
    const [bx, by] = points[points.length - 2];
    const [ux, uy] = [Math.sign(ex - bx), Math.sign(ey - by)];
    const wing = (back: number, out: number) =>
      `${round(ex - ux * back - uy * out)} ${round(ey - uy * back + ux * out)}`;
    if (style === 'message') {
      found.push(
        `<path d="M${wing(9, 4.5)}L${round(ex)} ${round(ey)}L${wing(9, -4.5)}z" fill="${theme.paper}" stroke="${ink}" stroke-width="1.25"/>`
      );
    } else if (style === 'note') {
      continue;
    } else if (look.arrow === 'solid') {
      found.push(
        `<path d="M${wing(9, 4)}L${round(ex)} ${round(ey)}L${wing(9, -4)}z" fill="${ink}"/>`
      );
    } else {
      found.push(
        `<path d="M${wing(8, 4)}L${round(ex)} ${round(ey)}L${wing(8, -4)}" fill="none" stroke="${ink}" stroke-width="1.25"/>`
      );
    }
  }
  return found;
};
