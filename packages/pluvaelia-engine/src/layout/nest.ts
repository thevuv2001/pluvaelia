import type { Placement } from './place.js';

/** A node, or a frame around other items. */
export interface NestItem {
  /** The node of the flow. Frames have none. */
  node?: number;
  children: NestItem[];
  /** Nodes that stand right beside this one, such as notes. */
  beside: number[];
  /** Stands behind the others of its layer, whatever leads to it. */
  parent?: NestItem;
}

export interface NestEdge {
  from: NestItem;
  to: NestItem;
}

interface Block {
  width: number;
  height: number;
  cells: { node: number; column: number; row: number }[];
}

const shift = ({ cells }: Block, column: number, row: number) =>
  cells.map((cell) => ({ node: cell.node, column: cell.column + column, row: cell.row + row }));

/** The rank of each block, with edges that would close a cycle left out. */
const layersOf = (count: number, edges: [number, number][]): number[] => {
  const out: number[][] = Array.from({ length: count }, () => []);
  const hasInput = new Array<boolean>(count).fill(false);
  for (const [from, to] of edges) {
    out[from].push(to);
    hasInput[to] = true;
  }
  const state = new Uint8Array(count);
  const order: number[] = [];
  const kept: number[][] = Array.from({ length: count }, () => []);
  // What nothing leads to starts, so that a diagram begins where its author begins.
  const roots = [...Array(count).keys()].sort((a, b) => Number(hasInput[a]) - Number(hasInput[b]));
  for (const root of roots) {
    if (state[root]) {
      continue;
    }
    const stack: [number, number][] = [[root, 0]];
    state[root] = 1;
    while (stack.length > 0) {
      const top = stack[stack.length - 1];
      const to = out[top[0]][top[1]++];
      if (to === undefined) {
        state[top[0]] = 2;
        order.push(top[0]);
        stack.pop();
      } else if (state[to] !== 1) {
        kept[top[0]].push(to);
        if (state[to] === 0) {
          state[to] = 1;
          stack.push([to, 0]);
        }
      }
    }
  }
  order.reverse();
  const layer = new Array<number>(count).fill(0);
  const isLed = new Array<boolean>(count).fill(false);
  for (const block of order) {
    for (const to of kept[block]) {
      layer[to] = Math.max(layer[to], layer[block] + 1);
      isLed[to] = true;
    }
  }
  for (const block of [...order].reverse()) {
    if (!isLed[block] && kept[block].length > 0) {
      layer[block] = Math.min(...kept[block].map((to) => layer[to])) - 1;
    }
  }
  return layer;
};

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** Puts linked blocks in layers, each near the ones it is linked to. */
const layLinked = (blocks: Block[], edges: [number, number][]): Block => {
  const layer = layersOf(blocks.length, edges);
  const layers: number[][] = [];
  for (const [block, at] of layer.entries()) {
    (layers[at] ??= []).push(block);
  }
  const near: number[][] = blocks.map(() => []);
  for (const [from, to] of edges) {
    near[from].push(to);
    near[to].push(from);
  }
  const start = new Array<number>(blocks.length).fill(0);
  const spread = (list: number[], wanted: (block: number) => number) => {
    let free = Number.NEGATIVE_INFINITY;
    for (const block of list) {
      start[block] = Math.max(free, Math.floor(wanted(block) + 0.01));
      free = start[block] + blocks[block].width;
    }
  };
  for (const list of layers) {
    let at = 0;
    spread(list, (block) => (at += blocks[block].width) - blocks[block].width);
  }
  const middle = (block: number) => start[block] + (blocks[block].width - 1) / 2;
  const settle = (list: number[], isKnown: (block: number) => boolean) => {
    const wanted = new Map(
      list.map((block) => {
        const known = near[block].filter(isKnown);
        return [block, known.length > 0 ? mean(known.map(middle)) : middle(block)];
      })
    );
    list.sort((a, b) => wanted.get(a)! - wanted.get(b)!);
    spread(list, (block) => wanted.get(block)! - (blocks[block].width - 1) / 2);
    // Pushed to the right only, the layer would drift away from what it belongs to.
    const drift = Math.round(mean(list.map((block) => middle(block) - wanted.get(block)!)) - 0.01);
    if (drift > 0) {
      for (const block of list) {
        start[block] -= drift;
      }
    }
  };
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 1; i < layers.length; i++) {
      settle(layers[i], (block) => layer[block] < i);
    }
    if (pass < 3) {
      for (let i = layers.length - 2; i >= 0; i--) {
        settle(layers[i], (block) => layer[block] > i);
      }
    }
  }
  const left = Math.min(...start);
  const cells: Block['cells'] = [];
  let row = 0;
  for (const list of layers) {
    for (const block of list) {
      cells.push(...shift(blocks[block], start[block] - left, row));
    }
    row += Math.max(...list.map((block) => blocks[block].height));
  }
  const width = Math.max(...blocks.map((block, i) => start[i] - left + block.width));
  return { width, height: row, cells };
};

/** Fills rows with blocks that have nothing to do with each other. */
const pack = (blocks: Block[]): Block => {
  const area = blocks.reduce((sum, { width, height }) => sum + width * height, 0);
  const limit = Math.max(...blocks.map(({ width }) => width), Math.ceil(Math.sqrt(area * 1.6)));
  const cells: Block['cells'] = [];
  let [column, row, tall, wide] = [0, 0, 0, 0];
  for (const block of blocks) {
    if (column + block.width > limit) {
      [column, row, tall] = [0, row + tall, 0];
    }
    cells.push(...shift(block, column, row));
    column += block.width;
    tall = Math.max(tall, block.height);
    wide = Math.max(wide, column);
  }
  return { width: wide, height: row + tall, cells };
};

const layBlock = (item: NestItem, edges: NestEdge[]): Block => {
  const inside =
    item.children.length > 0
      ? layInside(item, edges)
      : { width: 1, height: 1, cells: [{ node: item.node!, column: 0, row: 0 }] };
  return item.beside.reduce(
    (block, node) => ({
      width: block.width + 1,
      height: block.height,
      cells: [...block.cells, { node, column: block.width, row: 0 }],
    }),
    inside
  );
};

/** The child of `owner` that holds an item, or -1. */
const childOf = (owner: NestItem, item: NestItem): number => {
  let at: NestItem | undefined = item;
  while (at && at.parent !== owner) {
    at = at.parent;
  }
  return at ? owner.children.indexOf(at) : -1;
};

const layInside = (owner: NestItem, edges: NestEdge[]): Block => {
  const blocks = owner.children.map((child) => layBlock(child, edges));
  const lifted = edges
    .map(({ from, to }): [number, number] => [childOf(owner, from), childOf(owner, to)])
    .filter(([from, to]) => from >= 0 && to >= 0 && from !== to);
  const group = blocks.map((_, i) => i);
  const find = (i: number): number => (group[i] === i ? i : (group[i] = find(group[i])));
  for (const [from, to] of lifted) {
    group[Math.max(find(from), find(to))] = Math.min(find(from), find(to));
  }
  const parts = new Map<number, number[]>();
  for (const i of group.keys()) {
    const key = find(i);
    parts.set(key, [...(parts.get(key) ?? []), i]);
  }
  return pack(
    [...parts.values()].map((members) =>
      members.length === 1
        ? blocks[members[0]]
        : layLinked(
            members.map((member) => blocks[member]),
            lifted
              .filter(([from]) => members.includes(from))
              .map(([from, to]): [number, number] => [members.indexOf(from), members.indexOf(to)])
          )
    )
  );
};

/** Places nodes inside nested frames, so that no frame holds a node that is not its own. */
export const placeNested = (root: NestItem, edges: NestEdge[], count: number): Placement => {
  const block =
    root.children.length > 0 ? layInside(root, edges) : { width: 1, height: 1, cells: [] };
  const row = new Array<number>(count).fill(0);
  const column = new Array<number>(count).fill(0);
  for (const cell of block.cells) {
    row[cell.node] = cell.row;
    column[cell.node] = cell.column;
  }
  return {
    row,
    column,
    span: column.map((c): [number, number] => [c, c]),
    rows: block.height,
    columns: block.width,
    laneStart: [0, block.width],
    back: [],
  };
};
