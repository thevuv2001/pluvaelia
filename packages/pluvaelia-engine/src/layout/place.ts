import type { Flow } from '../core/flow.js';

/**
 * Where each node stands on a grid. Rows run along the flow and columns across it, whatever the
 * direction of the diagram is.
 */
export interface Placement {
  row: number[];
  column: number[];
  /** First and last column of a node. Only bars take more than one. */
  span: [number, number][];
  rows: number;
  columns: number;
  /** First column of each lane, and the count of columns behind the last one. */
  laneStart: number[];
  /** Edges that run against the flow. */
  back: boolean[];
}

const rank = (flow: Flow) => {
  const count = flow.nodes.length;
  const out: number[][] = Array.from({ length: count }, () => []);
  for (const [index, edge] of flow.edges.entries()) {
    out[edge.from].push(index);
  }
  // Edges to a node that is still open close a cycle. The search keeps its own stack, because a
  // long diagram would exhaust the one of the language.
  const back = flow.edges.map(({ from, to }) => from === to);
  const isBeside = (edge: number) =>
    flow.nodes[flow.edges[edge].to].beside === flow.edges[edge].from;
  const state = new Uint8Array(count);
  const order: number[] = [];
  for (let root = 0; root < count; root++) {
    if (state[root]) {
      continue;
    }
    const stack: [number, number][] = [[root, 0]];
    state[root] = 1;
    while (stack.length > 0) {
      const top = stack[stack.length - 1];
      const edge = out[top[0]][top[1]++];
      if (edge === undefined) {
        state[top[0]] = 2;
        order.push(top[0]);
        stack.pop();
        continue;
      }
      const { to } = flow.edges[edge];
      if (state[to] === 1) {
        back[edge] = true;
      } else if (state[to] === 0) {
        state[to] = 1;
        stack.push([to, 0]);
      }
    }
  }
  order.reverse();
  const row = new Array<number>(count).fill(0);
  const hasInput = new Array<boolean>(count).fill(false);
  for (const node of order) {
    for (const index of out[node]) {
      if (!back[index]) {
        const { to } = flow.edges[index];
        row[to] = Math.max(row[to], row[node] + 1);
        hasInput[to] = true;
      }
    }
  }
  // What nothing leads to stands right before what it leads to.
  for (const node of order) {
    const next = out[node]
      .filter((index) => !back[index] && !isBeside(index))
      .map((index) => row[flow.edges[index].to]);
    if (!hasInput[node] && next.length > 0) {
      row[node] = Math.min(...next) - 1;
    }
  }
  for (const { id, beside } of flow.nodes) {
    if (beside !== undefined) {
      row[id] = row[beside];
    }
  }
  return { row, back, out };
};

export const place = (flow: Flow): Placement => {
  const { row, back, out } = rank(flow);
  const count = flow.nodes.length;
  const laneIds = flow.lanes.map(({ id }) => id);
  const laneCount = Math.max(1, laneIds.length);
  const laneOf = flow.nodes.map(({ lane }) => Math.max(0, lane ? laneIds.indexOf(lane) : 0));
  const taken: Set<number>[][] = Array.from({ length: laneCount }, () => []);
  const local = new Array<number>(count).fill(-1);
  const isFree = (lane: number, r: number, c: number) => !taken[lane][c]?.has(r);
  const put = (node: number, wanted: number) => {
    const lane = laneOf[node];
    let c = wanted;
    while (!isFree(lane, row[node], c)) {
      c++;
    }
    (taken[lane][c] ??= new Set()).add(row[node]);
    local[node] = c;
  };

  // Each arm is followed to its end before the next one, so that an arm with decisions of its own
  // keeps its columns together and the next arm stands beside all of them.
  for (let root = 0; root < count; root++) {
    if (local[root] >= 0) {
      continue;
    }
    const stack: { node: number; columns: number[] }[] = [
      { node: root, columns: new Array<number>(laneCount).fill(0) },
    ];
    while (stack.length > 0) {
      const { node, columns } = stack.pop()!;
      if (local[node] >= 0) {
        continue;
      }
      const lane = laneOf[node];
      const { closes } = flow.nodes[node];
      const opener = closes !== undefined && laneOf[closes] === lane ? local[closes] : -1;
      put(node, opener >= 0 ? opener : columns[lane]);
      const next = [...columns];
      next[lane] = local[node];
      for (let i = out[node].length - 1; i >= 0; i--) {
        if (!back[out[node][i]]) {
          stack.push({ node: flow.edges[out[node][i]].to, columns: next });
        }
      }
    }
  }

  // Nothing but its members stands inside the box of a group.
  for (const { nodes } of flow.groups) {
    const members = new Set(nodes);
    for (let lane = 0; lane < laneCount; lane++) {
      const inside = nodes.filter((node) => laneOf[node] === lane);
      if (inside.length === 0) {
        continue;
      }
      const rows = nodes.map((node) => row[node]);
      const [top, bottom] = [Math.min(...rows), Math.max(...rows)];
      const columns = inside.map((node) => local[node]);
      const [left, right] = [Math.min(...columns), Math.max(...columns)];
      for (let node = 0; node < count; node++) {
        const isInside =
          laneOf[node] === lane &&
          row[node] >= top &&
          row[node] <= bottom &&
          local[node] >= left &&
          local[node] <= right;
        if (isInside && !members.has(node)) {
          taken[lane][local[node]].delete(row[node]);
          put(node, right + 1);
        }
      }
    }
  }

  const laneStart = [0];
  for (let lane = 0; lane < laneCount; lane++) {
    laneStart.push(laneStart[lane] + Math.max(1, taken[lane].length));
  }
  const column = local.map((c, node) => laneStart[laneOf[node]] + c);
  const span = column.map((c): [number, number] => [c, c]);
  const cells = new Set(column.map((c, node) => `${row[node]}:${c}`));
  for (const { id, kind } of flow.nodes) {
    if (kind !== 'bar') {
      continue;
    }
    const near = flow.edges.flatMap(({ from, to }, i) =>
      back[i] ? [] : from === id ? [column[to]] : to === id ? [column[from]] : []
    );
    const [first, last] = [Math.min(column[id], ...near), Math.max(column[id], ...near)];
    let isClear = true;
    for (let c = first; c <= last; c++) {
      isClear &&= c === column[id] || !cells.has(`${row[id]}:${c}`);
    }
    if (isClear) {
      span[id] = [first, last];
      for (let c = first; c <= last; c++) {
        cells.add(`${row[id]}:${c}`);
      }
    }
  }
  return {
    row,
    column,
    span,
    rows: Math.max(0, ...row) + 1,
    columns: laneStart[laneCount],
    laneStart,
    back,
  };
};
