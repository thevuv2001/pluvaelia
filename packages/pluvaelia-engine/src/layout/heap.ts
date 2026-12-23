/** The smallest cost first. */
export class Heap {
  private readonly keys: number[] = [];
  private readonly costs: number[] = [];

  get size(): number {
    return this.keys.length;
  }

  push(key: number, cost: number): void {
    const { keys, costs } = this;
    let at = keys.length;
    keys.push(key);
    costs.push(cost);
    while (at > 0) {
      const up = (at - 1) >> 1;
      if (costs[up] <= cost) {
        break;
      }
      keys[at] = keys[up];
      costs[at] = costs[up];
      at = up;
    }
    keys[at] = key;
    costs[at] = cost;
  }

  pop(): number {
    const { keys, costs } = this;
    const first = keys[0];
    const key = keys.pop()!;
    const cost = costs.pop()!;
    const { length } = keys;
    if (length > 0) {
      let at = 0;
      for (;;) {
        let down = 2 * at + 1;
        if (down >= length) {
          break;
        }
        if (down + 1 < length && costs[down + 1] < costs[down]) {
          down++;
        }
        if (costs[down] >= cost) {
          break;
        }
        keys[at] = keys[down];
        costs[at] = costs[down];
        at = down;
      }
      keys[at] = key;
      costs[at] = cost;
    }
    return first;
  }
}
