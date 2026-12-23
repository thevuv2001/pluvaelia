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

/** How dear it is to leave by a side, and to arrive while moving in a direction. */
const LEAVE = [0, 2, 9, 2];
const ARRIVE = [0, 2.5, 12, 2.5];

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
  /** Lines on the piece that leaves a point to the right and downwards. */
  const right: number[][] = Array.from({ length: width * height }, () => []);
  const down: number[][] = Array.from({ length: width * height }, () => []);
  /** Lines that pass a point straight on. */
  const passH: number[][] = Array.from({ length: width * height }, () => []);
  const passV: number[][] = Array.from({ length: width * height }, () => []);
  const fans = fansOf(flow);
  const usedOut = new Uint8Array(flow.nodes.length * 4);
  const usedIn = new Uint8Array(flow.nodes.length * 4);

  const best = new Float64Array(width * height * 4);
  const previous = new Int32Array(width * height * 4);

  const find = (index: number): GridPoint[] => {
    const { from, to } = flow.edges[index];
    const isBar = flow.nodes[from].kind === 'bar';
    const intoBar = flow.nodes[to].kind === 'bar';
    const isSplit = /decision|gateway/.test(flow.nodes[from].kind);
    const isMerge = /merge|gateway/.test(flow.nodes[to].kind);
    best.fill(Number.POSITIVE_INFINITY);
    previous.fill(-1);
    const heap = new Heap();
    const goalX = 2 * placed.column[to] + 1;
    const goalY = 2 * placed.row[to] + 1;
    const [goalLeft, goalRight] = placed.span[to].map((c) => 2 * c + 1);
    const guess = (x: number, y: number) => {
      const sideways = x < goalLeft ? goalLeft - x : x > goalRight ? x - goalRight : 0;
      return (sideways + Math.abs(y - goalY)) * COST.shared;
    };
    const stepCost = (at: number, x: number, y: number, d: number): number => {
      const isAcross = d === 1 || d === 3;
      const piece = d === 0 || d === 1 ? at : d === 2 ? at - width : at - 1;
      const others = (isAcross ? right : down)[piece];
      if (others.length === 0) {
        return 1;
      }
      let cost = 1;
      const isChannel = isAcross ? y % 2 === 0 : x % 2 === 0;
      for (const other of others) {
        if (flow.isApart) {
          // Lines at one side of a node are parted later, see `spread`.
          const { from: a, to: b } = flow.edges[other];
          const isNear = [from, to].some((node) => node === a || node === b);
          cost += isChannel ? COST.beside : isNear ? 2.5 : COST.onTop;
        } else if (
          flow.edges[other].to === to &&
          flow.edges[other].style === flow.edges[index].style
        ) {
          cost = Math.min(cost, COST.shared);
        } else if (flow.edges[other].from === from && fans.has(from)) {
          cost = Math.min(cost, COST.shared);
        } else if (flow.edges[other].from === from) {
          cost += isChannel ? COST.beside : 6;
        } else {
          cost += isChannel ? COST.beside : COST.onTop;
        }
      }
      return cost;
    };
    const crossCost = (at: number, d: number) => {
      const others = (d === 1 || d === 3 ? passV : passH)[at];
      let cost = 0;
      for (const other of others) {
        const isOwn =
          (!flow.isApart && flow.edges[other].to === to) ||
          (fans.has(from) && flow.edges[other].from === from);
        cost += isOwn ? 0.5 : COST.cross;
      }
      return cost;
    };
    const relax = (key: number, cost: number, before: number) => {
      if (cost < best[key] - 1e-9) {
        best[key] = cost;
        previous[key] = before;
        const at = key >> 2;
        heap.push(key, cost + guess(at % width, Math.floor(at / width)));
      }
    };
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
          cost += usedIn[from * 4 + d] ? (flow.isApart ? 3 : 14) : 0;
          cost += usedOut[from * 4 + d] && !fans.has(from) ? (isSplit ? 12 : 3) : 0;
        }
        relax(
          (start + DY[d] * width + DX[d]) * 4 + d,
          cost + stepCost(start, x0, y0, d),
          -2 - start
        );
      }
    }
    let end = -1;
    while (heap.size > 0) {
      const key = heap.pop();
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
          cost += intoBar ? 0 : usedOut[to * 4 + sideOfArrival(turn)] ? (flow.isApart ? 3 : 14) : 0;
          cost += intoBar ? 0 : Math.abs(nx - goalX);
        }
        relax(next * 4 + turn, cost, key);
      }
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
      (y1 === y2 ? right : down)[piece].push(index);
      const after = points[i + 1];
      if (after) {
        if (after[0] === x1) {
          passV[y2 * width + x2].push(index);
        } else if (after[1] === y1) {
          passH[y2 * width + x2].push(index);
        }
      }
    }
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
