import { render } from './index.js';
import type { Box } from './layout/crowd.js';
import { Crowd } from './layout/crowd.js';
import { Heap } from './layout/heap.js';

/** The same numbers in every run. */
const numbers = (seed: number) => () => (seed = (seed * 48_271) % 2_147_483_647) / 2_147_483_647;

describe('large diagrams', () => {
  it('counts the boxes at a place as if each of them were asked', () => {
    const next = numbers(7);
    const box = (): Box => {
      const [left, top] = [next() * 3000 - 1000, next() * 3000 - 1000];
      return { left, top, right: left + next() * 900, bottom: top + next() * 300 };
    };
    const boxes = Array.from({ length: 300 }, box);
    const crowd = new Crowd(boxes);
    for (let i = 0; i < 200; i++) {
      const own = box();
      const hits = boxes.filter(
        (other) =>
          other.left < own.right &&
          own.left < other.right &&
          other.top < own.bottom &&
          own.top < other.bottom
      );
      expect(crowd.count(own)).toBe(hits.length);
    }
  });

  it('gives the smallest cost first, also after the costs changed', () => {
    const next = numbers(3);
    const heap = new Heap();
    const costs = Array.from({ length: 3000 }, next);
    for (const [key, cost] of costs.entries()) {
      heap.push(key, cost);
    }
    const sorted = (list: number[]) => [...list].sort((a, b) => a - b);
    const first = Array.from({ length: 1000 }, () => costs[heap.pop()]);
    expect(first).toEqual(sorted(costs).slice(0, 1000));
    heap.sort((key) => -costs[key]);
    const rest = Array.from({ length: heap.size }, () => costs[heap.pop()]);
    expect(rest).toEqual(sorted(costs).slice(1000).reverse());
  });

  it('draws every class and every line of a model with a thousand classes', () => {
    const next = numbers(5);
    const code = ['class'];
    for (let i = 0; i < 1000; i++) {
      code.push(`class C${i}`);
    }
    for (let i = 1; i < 1000; i++) {
      code.push(`C${Math.max(0, i - 1 - Math.floor(next() * 20))} --> C${i} : uses ${i}`);
    }
    const { svg, problems } = render(code.join('\n'));
    expect(problems).toEqual([]);
    expect(svg).not.toMatch(/NaN|undefined/);
    expect(svg.match(/>C\d+</g)).toHaveLength(1000);
    expect(svg.match(/>uses \d+</g)).toHaveLength(999);
    // Each line ends with an open arrowhead.
    expect(svg.match(/<path d="M[^"HV]*L[^"HV]*L[^"HV]*" fill="none"/g)).toHaveLength(999);
  });
});
