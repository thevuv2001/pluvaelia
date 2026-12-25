import type { Flow } from '../core/flow.js';
import { fansOf } from '../core/flow.js';
import { Heap } from './heap.js';
import type { Placement } from './place.js';

/**
 * Points of the grid on which lines run. Column `c` has its middle at `2c + 1` and row `r` at
 * `2r + 1`; the even lines between them are channels, which grow with the lines they hold.
 */
export type GridPoint = [x: number, y: number];

/** Down, right, up, left. */
const DX = [0, 1, 0, -1];
const DY = [1, 0, -1, 0];

const COST = {
  bend: 3,
  cross: 5,
  /** Beside another line in a channel. */
  beside: 0.4,
  /** On top of another line in the middle of a column or row, where nothing can part them. */
  onTop: 30,
  /** On the rail of a line that ends at the same node. */
  shared: 0.55,
};
/** Like `onTop`, for two lines with a node in common that are parted later. */
const NEAR = 2.5;

/** How dear it is to leave by a side, and to arrive while moving in a direction. */
const LEAVE = [0, 2, 9, 2];
const ARRIVE = [0, 2.5, 12, 2.5];

/** What a step costs in a channel with so many lines, by their count. */
const beside = [1];
const besideCost = (count: number): number => {
  while (beside.length <= count) {
    beside.push(beside[beside.length - 1] + COST.beside);
  }
  return beside[count];
};

const keep = (lists: (number[] | undefined)[], at: number, line: number): void => {
  (lists[at] ??= []).push(line);
};

/**
 * Steps after which a search becomes impatient. Up to then it finds the best way, which is enough
 * for all but large diagrams. From then on it heads for its goal and takes a good way instead, the
 * straighter the longer it lasts. The more lines there are, the sooner that happens.
 */
const PATIENCE = { most: 10_000, least: 2000, ofAll: 3_000_000 };
const HURRY = 2;

const sideOfArrival = (direction: number) => (direction + 2) % 4;

export const route = (flow: Flow, placed: Placement): GridPoint[][] => {
  const width = 2 * placed.columns + 1;
  const height = 2 * placed.rows + 1;
  const owner = new Int32Array(width * height).fill(-1);
  for (const { id } of flow.nodes) {
    for (let x = 2 * placed.span[id][0] + 1; x <= 2 * placed.span[id][1] + 1; x++) {
      owner[(2 * placed.row[id] + 1) * width + x] = id;
    }
  }
  const size = width * height;
  /**
   * Lines on the piece that leaves a point downwards and to the right, and lines that pass a point
   * straight on, upright and across. Most points have none.
   */
  const along = [new Array<number[] | undefined>(size), new Array<number[] | undefined>(size)];
  const past = [new Array<number[] | undefined>(size), new Array<number[] | undefined>(size)];
  /**
   * When every line keeps its own way, the cost of a step hardly depends on the line that is looked
   * for. It is known before the search then: of a step on a piece, and of crossing what passes.
   */
  const isApart = Boolean(flow.isApart);
  const known = isApart ? size : 0;
  const stepCosts = [new Float64Array(known).fill(1), new Float64Array(known).fill(1)];
  const crossCosts = [new Float64Array(known), new Float64Array(known)];
  /** Pieces in the middle of a column or row, by the line on them, and the lines of a node. */
  const middles: [axis: number, piece: number][][] = flow.edges.map(() => []);
  const linesOf: number[][] = flow.nodes.map(() => []);
  /** Lines at one side of a node are parted later, see `spread`, so they may lie on each other. */
  const allowNear = (from: number, to: number, change: number) => {
    const apply = (line: number) => {
      for (const [axis, piece] of middles[line]) {
        stepCosts[axis][piece] += change;
      }
    };
    linesOf[from].forEach(apply);
    for (const line of linesOf[to]) {
      if (flow.edges[line].from !== from && flow.edges[line].to !== from) {
        apply(line);
      }
    }
  };
  const fans = fansOf(flow);
  const usedOut = new Uint8Array(flow.nodes.length * 4);
  const usedIn = new Uint8Array(flow.nodes.length * 4);

  // One search sees a small part of a large grid, so only what it changed is cleared behind it.
  const best = new Float64Array(size * 4).fill(Number.POSITIVE_INFINITY);
  const previous = new Int32Array(size * 4);
  const isDone = new Uint8Array(size * 4);
  const touched: number[] = [];
  const patience = Math.max(
    PATIENCE.least,
    Math.min(PATIENCE.most, Math.round(PATIENCE.ofAll / flow.edges.length))
  );
  const heap = new Heap();

  const find = (index: number): GridPoint[] => {
    const { from, to, style } = flow.edges[index];
    const isBar = flow.nodes[from].kind === 'bar';
    const intoBar = flow.nodes[to].kind === 'bar';
    const isSplit = /decision|gateway/.test(flow.nodes[from].kind);
    const isMerge = /merge|gateway/.test(flow.nodes[to].kind);
    const isFan = fans.has(from);
    for (const key of touched) {
      best[key] = Number.POSITIVE_INFINITY;
      isDone[key] = 0;
    }
    touched.length = 0;
    heap.clear();
    const goalX = 2 * placed.column[to] + 1;
    const goalY = 2 * placed.row[to] + 1;
    const [goalLeft, goalRight] = placed.span[to].map((c) => 2 * c + 1);
    const stepCost = (at: number, x: number, y: number, d: number): number => {
      const axis = d & 1;
      const piece = d < 2 ? at : d === 2 ? at - width : at - 1;
      if (isApart) {
        return stepCosts[axis][piece];
      }
      const others = along[axis][piece];
      if (!others) {
        return 1;
      }
      const isChannel = (axis === 1 ? y : x) % 2 === 0;
      let cost = 1;
      for (const other of others) {
        const edge = flow.edges[other];
        if ((edge.to === to && edge.style === style) || (edge.from === from && isFan)) {
          cost = Math.min(cost, COST.shared);
        } else if (edge.from === from) {
          cost += isChannel ? COST.beside : 6;
        } else {
          cost += isChannel ? COST.beside : COST.onTop;
        }
      }
      return cost;
    };
    const crossCost = (at: number, d: number): number => {
      const across = 1 - (d & 1);
      if (isApart) {
        return crossCosts[across][at];
      }
      let cost = 0;
      for (const other of past[across][at] ?? []) {
        const edge = flow.edges[other];
        const isOwn = edge.to === to || (isFan && edge.from === from);
        cost += isOwn ? 0.5 : COST.cross;
      }
      return cost;
    };
    const distance = (x: number, y: number) => {
      const sideways = x < goalLeft ? goalLeft - x : x > goalRight ? x - goalRight : 0;
      return sideways + Math.abs(y - goalY);
    };
    let pull = COST.shared;
    const relax = (x: number, y: number, d: number, cost: number, before: number) => {
      const key = (y * width + x) * 4 + d;
      if (cost < best[key] - 1e-9 && !(isDone[key] && pull > 1)) {
        if (best[key] === Number.POSITIVE_INFINITY) {
          touched.push(key);
        }
        best[key] = cost;
        previous[key] = before;
        isDone[key] = 0;
        heap.push(key, cost + distance(x, y) * pull);
      }
    };
    if (isApart) {
      allowNear(from, to, NEAR - COST.onTop);
    }
    const y0 = 2 * placed.row[from] + 1;
    for (let c = placed.span[from][0]; c <= placed.span[from][1]; c++) {
      const x0 = 2 * c + 1;
      const start = y0 * width + x0;
      for (let d = 0; d < 4; d++) {
        if (isBar && d % 2 === 1) {
          continue;
        }
        const isOwn = owner[start + DY[d] * width + DX[d]] === from;
        if (isOwn) {
          continue;
        }
        let cost = LEAVE[d] + Math.abs(c - placed.column[from]) * (isBar ? 0 : 1);
        if (!isBar) {
          cost += usedIn[from * 4 + d] ? (isApart ? 3 : 14) : 0;
          cost += usedOut[from * 4 + d] && !isFan ? (isSplit ? 12 : 3) : 0;
        }
        relax(x0 + DX[d], y0 + DY[d], d, cost + stepCost(start, x0, y0, d), -2 - start);
      }
    }
    let end = -1;
    for (let steps = 0; heap.size > 0; steps++) {
      if (steps === patience) {
        pull = pull < 1 ? HURRY : pull * 2;
        steps = 0;
        heap.sort((key) => {
          const at = key >> 2;
          const x = at % width;
          return best[key] + distance(x, (at - x) / width) * pull;
        });
      }
      const key = heap.pop();
      // It was reached on a cheaper way since, and that one is done.
      if (isDone[key]) {
        continue;
      }
      isDone[key] = 1;
      const at = key >> 2;
      const d = key & 3;
      if (owner[at] === to) {
        end = key;
        break;
      }
      if (owner[at] >= 0) {
        continue;
      }
      const x = at % width;
      const y = (at - x) / width;
      for (let turn = 0; turn < 4; turn++) {
        if (turn === (d + 2) % 4) {
          continue;
        }
        const nx = x + DX[turn];
        const ny = y + DY[turn];
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) {
          continue;
        }
        const next = ny * width + nx;
        if (owner[next] >= 0 && owner[next] !== to) {
          continue;
        }
        let cost = best[key] + stepCost(at, x, y, turn);
        cost += turn === d ? crossCost(at, d) : COST.bend;
        if (owner[next] === to) {
          if (intoBar && turn % 2 === 1) {
            continue;
          }
          cost += isMerge && turn % 2 === 1 ? 0.5 : ARRIVE[turn];
          cost += intoBar ? 0 : usedOut[to * 4 + sideOfArrival(turn)] ? (isApart ? 3 : 14) : 0;
          cost += intoBar ? 0 : Math.abs(nx - goalX);
        }
        relax(nx, ny, turn, cost, key);
      }
    }
    if (isApart) {
      allowNear(from, to, COST.onTop - NEAR);
    }
    if (end < 0) {
      return [];
    }
    const points: GridPoint[] = [];
    let key = end;
    while (key >= 0) {
      const at = key >> 2;
      points.push([at % width, Math.floor(at / width)]);
      key = previous[key];
    }
    const start = -2 - key;
    points.push([start % width, Math.floor(start / width)]);
    points.reverse();
    // The first step of a path tells the side it leaves by.
    const [a, b] = points;
    usedOut[from * 4 + DX.findIndex((dx, d) => dx === b[0] - a[0] && DY[d] === b[1] - a[1])] = 1;
    usedIn[to * 4 + sideOfArrival(end & 3)] = 1;
    for (let i = 1; i < points.length; i++) {
      const [x1, y1] = points[i - 1];
      const [x2, y2] = points[i];
      const piece = Math.min(y1, y2) * width + Math.min(x1, x2);
      const axis = y1 === y2 ? 1 : 0;
      keep(along[axis], piece, index);
      if (isApart) {
        if ((axis === 1 ? y1 : x1) % 2 === 0) {
          stepCosts[axis][piece] = besideCost(along[axis][piece]!.length);
        } else {
          stepCosts[axis][piece] += COST.onTop;
          middles[index].push([axis, piece]);
        }
      }
      const after = points[i + 1];
      if (after?.[axis] === points[i][axis]) {
        const at = y2 * width + x2;
        if (isApart) {
          crossCosts[axis][at] += COST.cross;
        } else {
          keep(past[axis], at, index);
        }
      }
    }
    linesOf[from].push(index);
    linesOf[to].push(index);
    return points;
  };

  // Short lines first, because they have the least choice. Loops go around what is there.
  const length = (index: number) => {
    const { from, to } = flow.edges[index];
    return (
      Math.abs(placed.row[from] - placed.row[to]) * 2 +
      Math.abs(placed.column[from] - placed.column[to]) +
      (placed.back[index] ? 1000 : 0)
    );
  };
  const paths: GridPoint[][] = flow.edges.map(() => []);
  const order = flow.edges.map((_, index) => index).sort((a, b) => length(a) - length(b) || a - b);
  for (const index of order) {
    if (flow.edges[index].from !== flow.edges[index].to) {
      paths[index] = find(index);
    }
  }
  return paths.map((points) => corners(points));
};

/** Only the ends and the bends of a path. */
const corners = (points: GridPoint[]): GridPoint[] =>
  points.filter(([x, y], i) => {
    const before = points[i - 1];
    const after = points[i + 1];
    return (
      !before ||
      !after ||
      !((before[0] === x && after[0] === x) || (before[1] === y && after[1] === y))
    );
  });
