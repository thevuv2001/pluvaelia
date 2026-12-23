export interface TreeBox<T> {
  item: T;
  /** Size across the levels, and along them. */
  across: number;
  along: number;
  children: TreeBox<T>[];
  /** Something hangs below it, so nothing else may stand there at any level. */
  isDeep?: boolean;
  /** Set by the layout: the middle across, and the start along. */
  middle: number;
  start: number;
}

/** What a subtree takes at each level, from its own middle. */
type Outline = [number, number][];

const lay = <T>(box: TreeBox<T>, gap: number): Outline => {
  const own: [number, number] = [-box.across / 2, box.across / 2];
  box.middle = 0;
  if (box.children.length === 0) {
    return box.isDeep ? Array.from({ length: 40 }, () => own) : [own];
  }
  const taken: Outline = [];
  for (const [i, child] of box.children.entries()) {
    const outline = lay(child, gap);
    let shift = 0;
    if (i > 0) {
      shift = Math.max(
        ...outline.flatMap(([low], level) => (taken[level] ? [taken[level][1] - low + gap] : []))
      );
    }
    child.middle = shift;
    for (const [level, [low, high]] of outline.entries()) {
      const [first, last] = taken[level] ?? [Infinity, -Infinity];
      taken[level] = [Math.min(first, low + shift), Math.max(last, high + shift)];
    }
  }
  const center = (box.children[0].middle + box.children.at(-1)!.middle) / 2;
  for (const child of box.children) {
    child.middle -= center;
  }
  return [own, ...taken.map(([low, high]): [number, number] => [low - center, high - center])];
};

/**
 * Gives every box of a tree its place. Boxes of one level start at one line, and a parent stands in
 * the middle of its children.
 */
export const layTree = <T>(
  root: TreeBox<T>,
  { gap, levelGap }: { gap: number; levelGap: number | ((level: number) => number) }
): { low: number; high: number; length: number } => {
  const outline = lay(root, gap);
  const sizes: number[] = [];
  const measure = (box: TreeBox<T>, level: number) => {
    sizes[level] = Math.max(sizes[level] ?? 0, box.along);
    for (const child of box.children) {
      measure(child, level + 1);
    }
  };
  measure(root, 0);
  const starts: number[] = [];
  let at = 0;
  for (const [level, size] of sizes.entries()) {
    starts.push(at);
    at += size + (typeof levelGap === 'number' ? levelGap : levelGap(level));
  }
  const place = (box: TreeBox<T>, middle: number, level: number) => {
    box.middle += middle;
    box.start = starts[level];
    for (const child of box.children) {
      place(child, box.middle, level + 1);
    }
  };
  place(root, 0, 0);
  return {
    low: Math.min(...outline.map(([low]) => low)),
    high: Math.max(...outline.map(([, high]) => high)),
    length: starts.at(-1)! + sizes.at(-1)!,
  };
};

export const treeBox = <T>(
  item: T,
  across: number,
  along: number,
  children: TreeBox<T>[]
): TreeBox<T> => ({ item, across, along, children, middle: 0, start: 0 });
