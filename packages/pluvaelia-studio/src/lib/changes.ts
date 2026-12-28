import { diagramKeyword } from '../core/editor-color.js';

/** What became of the things in a drawing, by the lines of the code that draw them. */
export interface Changes {
  /** Line numbers in the new code, from 1. */
  added: number[];
  changed: number[];
  removed: number;
  /** Another type of diagram, where nothing of the old one is left to compare. */
  other: boolean;
}

/** The line numbers that draw something of their own. */
export const drawnLines = (svg: string) =>
  new Set([...svg.matchAll(/<g[^>]*\sdata-line="(\d+)"/g)].map(([, line]) => Number(line)));

/** Pairs of equal lines, in order: the longest common subsequence of both texts. */
function pairs(a: string[], b: string[]) {
  const width = b.length + 1;
  const longest = new Uint32Array((a.length + 1) * width);
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      longest[i * width + j] =
        a[i] === b[j]
          ? longest[(i + 1) * width + j + 1] + 1
          : Math.max(longest[(i + 1) * width + j], longest[i * width + j + 1]);
    }
  }
  const found: [number, number][] = [];
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) found.push([i++, j++]);
    else if (longest[(i + 1) * width + j] >= longest[i * width + j + 1]) i += 1;
    else j += 1;
  }
  return found;
}

/** Compares two versions of a diagram. `draw` answers with the SVG of a code. */
export function changesOf(before: string, after: string, draw: (code: string) => string): Changes {
  const result: Changes = { added: [], changed: [], removed: 0, other: false };
  if (diagramKeyword(before) !== diagramKeyword(after)) return { ...result, other: true };
  const [a, b] = [before, after].map((code) =>
    code
      .trimEnd()
      .split('\n')
      .map((line) => line.trim())
  );
  const [old, now] = [drawnLines(draw(before)), drawnLines(draw(after))];
  let [i, j] = [0, 0];
  for (const [toI, toJ] of [...pairs(a, b), [a.length, b.length]]) {
    let gone = 0;
    for (; i < toI; i += 1) if (old.has(i + 1)) gone += 1;
    for (; j < toJ; j += 1) {
      if (!now.has(j + 1)) continue;
      // A line in the place of another one is that one, written anew.
      if (gone > 0) {
        gone -= 1;
        result.changed.push(j + 1);
      } else result.added.push(j + 1);
    }
    result.removed += gone;
    i = toI + 1;
    j = toJ + 1;
  }
  return result;
}
