import type { Flow } from '../core/flow.js';
import { fansOf } from '../core/flow.js';
import type { GridPoint } from './route.js';

interface Run {
  /** Index of the channel, an even number. */
  channel: number;
  from: number;
  to: number;
  target: number;
  /** The node with one rail for all ways out, or -1. */
  fan: number;
  style: string;
  members: { edge: number; corner: number }[];
  /** Where a line joins from the low (-1) or the high (1) side. */
  joints: { at: number; side: number }[];
  track: number;
}

export interface Tracks {
  /** Track of the piece that starts at corner `i` of an edge; undefined outside of channels. */
  of: (number | undefined)[][];
  /** Count of tracks by channel. */
  count: Map<number, number>;
}

const overlap = (a: Run, b: Run) => a.from < b.to && b.from < a.to;
const touch = (a: Run, b: Run) => a.from <= b.to && b.from <= a.to;

/** Crossings that arise when `a` lies on the low side of `b`. */
const crossings = (a: Run, b: Run) =>
  a.joints.filter(({ at, side }) => side > 0 && at > b.from && at < b.to).length +
  b.joints.filter(({ at, side }) => side < 0 && at > a.from && at < a.to).length;

/** Ways that would lie on top of each other when `a` lies on the low side of `b`. */
const clashes = (a: Run, b: Run) =>
  a.joints.filter(
    ({ at, side }) =>
      side > 0 && b.joints.some((other) => other.side < 0 && Math.abs(other.at - at) < 0.1)
  ).length * 3;

/**
 * Lines in one channel lie beside each other, in the order that crosses least. Lines that end at
 * the same node share one track.
 */
export const assignTracks = (flow: Flow, paths: GridPoint[][], axis: 0 | 1): Tracks => {
  const other = axis === 0 ? 1 : 0;
  const fans = fansOf(flow);
  const runs = new Map<number, Run[]>();
  const of: Tracks['of'] = paths.map((path) => path.map(() => undefined));
  for (const [edge, path] of paths.entries()) {
    for (let i = 0; i + 1 < path.length; i++) {
      const [a, b] = [path[i], path[i + 1]];
      if (a[axis] !== b[axis] || a[axis] % 2 === 1) {
        continue;
      }
      const joints = [
        [path[i - 1], a],
        [path[i + 2], b],
      ].flatMap(([near, corner]) =>
        near ? [{ at: corner[other], side: Math.sign(near[axis] - corner[axis]) }] : []
      );
      const list = runs.get(a[axis]) ?? [];
      runs.set(a[axis], list);
      list.push({
        channel: a[axis],
        from: Math.min(a[other], b[other]),
        to: Math.max(a[other], b[other]),
        target: flow.edges[edge].to,
        fan: fans.has(flow.edges[edge].from) ? flow.edges[edge].from : -1,
        style: flow.edges[edge].style,
        members: [{ edge, corner: i }],
        joints,
        track: 0,
      });
    }
  }
  const count = new Map<number, number>();
  for (const [channel, list] of runs) {
    const bundles: Run[] = [];
    for (const run of list.sort((a, b) => a.from - b.from)) {
      const rail = bundles.find(
        (known) =>
          !flow.isApart &&
          (known.target === run.target || (run.fan >= 0 && known.fan === run.fan)) &&
          known.style === run.style &&
          touch(known, run)
      );
      if (rail) {
        rail.from = Math.min(rail.from, run.from);
        rail.to = Math.max(rail.to, run.to);
        rail.members.push(...run.members);
        rail.joints.push(...run.joints);
      } else {
        bundles.push(run);
      }
    }
    const cost = (a: Run, b: Run) => crossings(a, b) + (flow.isApart ? clashes(a, b) : 0);
    const meets = flow.isApart ? touch : overlap;
    const score = new Map(
      bundles.map((a) => [
        a,
        bundles.reduce(
          (sum, b) => (a !== b && meets(a, b) ? sum + Math.sign(cost(a, b) - cost(b, a)) : sum),
          0
        ),
      ])
    );
    bundles.sort((a, b) => score.get(a)! - score.get(b)! || a.to - a.from - (b.to - b.from));
    let tracks = 0;
    for (const [i, run] of bundles.entries()) {
      for (const before of bundles.slice(0, i)) {
        if (touch(before, run)) {
          run.track = Math.max(run.track, before.track + 1);
        }
      }
      tracks = Math.max(tracks, run.track + 1);
      for (const { edge, corner } of run.members) {
        of[edge][corner] = run.track;
      }
    }
    count.set(channel, tracks);
  }
  return { of, count };
};
