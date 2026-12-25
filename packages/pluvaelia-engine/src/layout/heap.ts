/** The smallest cost first. */
export class Heap {
  private keys = new Int32Array(1024);
  private costs = new Float64Array(1024);
  private count = 0;

  get size(): number {
    return this.count;
  }

  clear(): void {
    this.count = 0;
  }

  push(key: number, cost: number): void {
    let at = this.count++;
    if (at === this.keys.length) {
      this.grow();
    }
    const { keys, costs } = this;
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

  /** Gives every key a new cost. */
  sort(costOf: (key: number) => number): void {
    const keys = this.keys.slice(0, this.count);
    this.clear();
    for (const key of keys) {
      this.push(key, costOf(key));
    }
  }

  pop(): number {
    const { keys, costs } = this;
    const first = keys[0];
    const length = --this.count;
    const key = keys[length];
    const cost = costs[length];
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
    return first;
  }

  private grow(): void {
    const { keys, costs } = this;
    this.keys = new Int32Array(keys.length * 2);
    this.keys.set(keys);
    this.costs = new Float64Array(costs.length * 2);
    this.costs.set(costs);
  }
}
