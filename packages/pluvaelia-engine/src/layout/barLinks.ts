import type { Area, Point } from '../render/draw.js';

export interface BarLink {
  /** Bars the arrow leaves and reaches. */
  from: Area;
  to: Area;
}

/** Room between the upright part of an arrow and the bar it points at. */
const REACH = 10;
const GAP = 3;

interface Way {
  points: Point[];
  /** Where the arrow runs up or down, and between which heights. */
  x: number;
  top: number;
  bottom: number;
}

const lengthOf = (points: Point[]): number =>
  points
    .slice(1)
    .reduce((sum, [x, y], i) => sum + Math.abs(x - points[i][0]) + Math.abs(y - points[i][1]), 0);

/** The way from one bar to the left side of another, with its upright part at x. */
const wayAt = ({ from, to }: BarLink, x: number): Way => {
  const isDown = from.y < to.y;
  const right = from.x + from.width;
  const middle = from.y + from.height / 2;
  const edge = isDown ? from.y + from.height : from.y;
  const goal: Point = [to.x, to.y + to.height / 2];
  const inset = Math.min(REACH, from.width / 2);
  const points: Point[] = [];
  let start = edge;
  if (x >= from.x + inset / 2 && x <= right - inset / 2) {
    points.push([x, edge]);
  } else if (x > right) {
    start = middle;
    points.push([right, middle], [x, middle]);
  } else {
    // Between the rows there is room to go back to the left.
    start = edge + (isDown ? GAP : -GAP);
    points.push([right - inset, edge], [right - inset, start], [x, start]);
  }
  points.push([x, goal[1]], goal);
  return { points, x, top: Math.min(start, goal[1]), bottom: Math.max(start, goal[1]) };
};

/**
 * Finds a way for every arrow between bars that stand in rows. An arrow goes around the bars of other
 * rows, and shares a line only with arrows that leave the same bar or reach the same one.
 */
export const linkBars = (links: BarLink[], obstacles: Area[], left: number): Point[][] => {
  const drawn: { link: BarLink; way: Way }[] = [];
  for (const link of links) {
    const { from, to } = link;
    if (from.y === to.y) {
      const y = from.y + from.height / 2;
      const points: Point[] = [
        [from.x + from.width, y],
        [to.x, y],
      ];
      drawn.push({ link, way: { points, x: to.x, top: y, bottom: y } });
      continue;
    }
    const right = from.x + from.width;
    // Only what stands between the two rows can be in the way.
    const top = Math.min(from.y, to.y) - GAP;
    const bottom = Math.max(from.y + from.height, to.y + to.height) + GAP;
    const others = obstacles.filter((area) => area !== from && area !== to);
    const between = others.filter(({ y, height }) => y < bottom && y + height > top);
    const near = drawn.filter(
      ({ link: other, way }) =>
        other.from !== from && other.to !== to && way.bottom > top && way.top < bottom
    );
    const columns = [
      right - Math.min(REACH, from.width / 2),
      right + REACH,
      to.x - REACH,
      ...others.flatMap((area) => [area.x - REACH, area.x + area.width + REACH]),
    ].flatMap((x) => [x, x - 5, x + 5]);
    const isFree = (x: number) => x >= left + 2 && x <= to.x - REACH + 0.01;
    const free = columns.filter(isFree);
    const costOf = (way: Way): number => {
      const hits = between.filter(
        ({ x, y, width, height }) =>
          way.x > x - 2 && way.x < x + width + 2 && way.bottom > y && way.top < y + height
      ).length;
      const shared = near.filter(
        ({ way: { x, top, bottom } }) =>
          Math.abs(x - way.x) < 4 && bottom > way.top && top < way.bottom
      ).length;
      return hits * 10_000 + shared * 1000 + way.points.length * 12 + lengthOf(way.points);
    };
    let way: Way | undefined;
    let least = Number.POSITIVE_INFINITY;
    for (const x of new Set(free.length > 0 ? free : [to.x - REACH])) {
      // The part behind the upright one is too long already.
      if (to.x - x > least) {
        continue;
      }
      const next = wayAt(link, x);
      const cost = costOf(next);
      if (cost < least - 0.01) {
        [way, least] = [next, cost];
      }
    }
    drawn.push({ link, way: way! });
  }
  return drawn.map(({ way }) => way.points);
};
