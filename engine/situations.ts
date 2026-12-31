/**
 * The different situations that can hold at the end of one hour, each packed into a few
 * integers so that identical ones are found quickly and take little memory.
 */
import type { Village } from './village.ts';

/** How to pack a list of cells into whole 32-bit integers. */
export interface Packing {
  /** How many integers one situation takes. */
  readonly words: number;
  /** For each cell, which integer it goes into, and how far it is shifted there. */
  readonly word: Int32Array;
  readonly shift: Int32Array;
  readonly mask: Int32Array;
}

export function planPacking(v: Village): Packing {
  const cells = v.widths.length;
  const word = new Int32Array(cells);
  const shift = new Int32Array(cells);
  const mask = new Int32Array(cells);
  let current = 0;
  let used = 0;
  v.widths.forEach((width, i) => {
    if (used + width > 32) {
      current++;
      used = 0;
    }
    word[i] = current;
    shift[i] = used;
    mask[i] = (1 << width) - 1;
    used += width;
  });
  return { words: current + 1, word, shift, mask };
}

/** A growing set of situations, numbered in the order in which they were first added. */
export class Situations {
  size = 0;
  private words: Int32Array<ArrayBuffer>;
  /** A hash table of situation numbers plus one, so that 0 means empty. */
  private table: Int32Array;
  private readonly key: Int32Array;
  private readonly packing: Packing;

  constructor(packing: Packing) {
    this.packing = packing;
    this.words = new Int32Array(1024 * packing.words);
    this.table = new Int32Array(4096);
    this.key = new Int32Array(packing.words);
  }

  /** Forgets every situation but keeps the memory for the next hour. */
  clear(): void {
    this.size = 0;
    this.table.fill(0);
  }

  /** The number of this situation. If it is new, it gets the next number, the old `size`. */
  add(cells: Int32Array): number {
    const { words, word, shift } = this.packing;
    const key = this.key;
    key.fill(0);
    for (let i = 0; i < cells.length; i++) key[word[i]!]! |= cells[i]! << shift[i]!;

    const last = this.table.length - 1;
    let slot = hash(key, 0, words) & last;
    for (;;) {
      const found = this.table[slot]! - 1;
      if (found < 0) break;
      if (this.matches(found)) return found;
      slot = (slot + 1) & last;
    }
    const index = this.size++;
    this.table[slot] = index + 1;
    if (this.size * words > this.words.length) this.words = doubled(this.words);
    this.words.set(key, index * words);
    if (this.size * 2 > this.table.length) this.growTable();
    return index;
  }

  /** Unpacks a situation into `cells`. */
  read(index: number, cells: Int32Array): void {
    const { words, word, shift, mask } = this.packing;
    const base = index * words;
    for (let i = 0; i < cells.length; i++) {
      cells[i] = (this.words[base + word[i]!]! >>> shift[i]!) & mask[i]!;
    }
  }

  private matches(index: number): boolean {
    const base = index * this.packing.words;
    for (let w = 0; w < this.key.length; w++) {
      if (this.words[base + w] !== this.key[w]) return false;
    }
    return true;
  }

  private growTable(): void {
    const { words } = this.packing;
    this.table = new Int32Array(this.table.length * 2);
    const last = this.table.length - 1;
    for (let index = 0; index < this.size; index++) {
      let slot = hash(this.words, index * words, words) & last;
      while (this.table[slot] !== 0) slot = (slot + 1) & last;
      this.table[slot] = index + 1;
    }
  }
}

function hash(from: Int32Array, base: number, words: number): number {
  let h = 0;
  for (let w = 0; w < words; w++) {
    h = Math.imul(h ^ from[base + w]!, 0x9e3779b1 | 0);
    h ^= h >>> 15;
  }
  h = Math.imul(h, 0x85ebca6b | 0);
  return h ^ (h >>> 13);
}

/** The same numbers in an array twice as long. */
export function doubled(array: Int32Array): Int32Array<ArrayBuffer> {
  const longer = new Int32Array(array.length * 2);
  longer.set(array);
  return longer;
}
