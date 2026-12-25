export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const CELL = 200;

/** Knows which boxes lie at a place, so that nobody has to ask each of them. */
export class Crowd {
  private readonly cells = new Map<number, Map<number, number[]>>();
  private readonly boxes: Box[] = [];
  /** The question at which a box was counted last, because it may lie in several cells. */
  private readonly seen: number[] = [];
  private question = 0;

  constructor(boxes: Box[] = []) {
    for (const box of boxes) {
      this.add(box);
    }
  }

  add(box: Box): void {
    const index = this.boxes.push(box) - 1;
    this.seen.push(0);
    const [first, last] = [Math.floor(box.left / CELL), Math.floor(box.right / CELL)];
    for (let row = Math.floor(box.top / CELL); row <= Math.floor(box.bottom / CELL); row++) {
      let cells = this.cells.get(row);
      if (!cells) {
        cells = new Map();
        this.cells.set(row, cells);
      }
      for (let column = first; column <= last; column++) {
        const cell = cells.get(column);
        if (cell) {
          cell.push(index);
        } else {
          cells.set(column, [index]);
        }
      }
    }
  }

  /** How many boxes share some room with this one. */
  count({ left, top, right, bottom }: Box): number {
    this.question++;
    let found = 0;
    for (let row = Math.floor(top / CELL); row <= Math.floor(bottom / CELL); row++) {
      const cells = this.cells.get(row);
      for (let column = Math.floor(left / CELL); column <= Math.floor(right / CELL); column++) {
        for (const index of cells?.get(column) ?? []) {
          const box = this.boxes[index];
          if (
            this.seen[index] !== this.question &&
            box.left < right &&
            left < box.right &&
            box.top < bottom &&
            top < box.bottom
          ) {
            this.seen[index] = this.question;
            found++;
          }
        }
      }
    }
    return found;
  }
}
