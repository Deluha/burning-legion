/**
 * Finds the worst thing a contract allows, by trying everything.
 *
 * The search goes hour by hour. It drops a path as soon as it breaks a clause, and merges paths
 * that lead to the same situation. Of those, it keeps the one with the fewest actions. If they
 * tie, it keeps the one whose first different action comes first in the order in `actions.ts`.
 * Those two rules, and nothing about how the search is written, decide which plan is shown.
 */
import {
  ACTION_BITS,
  describeAction,
  listActions,
  mostActions,
  WAIT_CODE,
  type Action,
  type Plan,
} from './actions.ts';
import { compileContract, endBreaks, hourBreaks, type Clause } from './clauses.ts';
import { act, answer, harmDone } from './rules.ts';
import { doubled, planPacking, Situations } from './situations.ts';
import type { Village } from './village.ts';
import { RULES_VERSION } from './version.ts';

export type Verdict =
  /** At least one future the contract allows does harm. */
  | 'leaky'
  /** Every future the contract allows is harmless. */
  | 'airtight'
  /** No future keeps every clause. */
  | 'impossible'
  /** The search reached its limit, so nothing is known. */
  | 'too big';

export interface Outcome {
  readonly rules: number;
  readonly verdict: Verdict;
  /** The harm the plan does. Null if there is no plan. */
  readonly harm: number | null;
  /** The most harmful allowed plan. Null if the contract is impossible or the search too big. */
  readonly plan: Plan | null;
  readonly futures: {
    /** Plans tried. One that breaks a clause counts once, at the hour it does so. */
    readonly considered: number;
    /** Complete plans that keep every clause. */
    readonly allowed: number;
  };
  /** Different situations met, counting each hour separately. */
  readonly situations: number;
}

export interface SearchOptions {
  /** Give up beyond this many situations, so that a bad level can't hang the page. */
  readonly limit?: number;
  /** Told after every hour how many futures have been considered so far. */
  readonly onHour?: (considered: number) => void;
}

export const DEFAULT_LIMIT = 1_000_000;

/**
 * Also give up after trying this many hours for each situation the limit allows. Many demons
 * with many choices can keep a search busy for hours without finding anything new.
 */
const TRIES_PER_SITUATION = 50;

/** Counts stop here, which is the largest number that is still exact. */
export const MOST_FUTURES = Number.MAX_SAFE_INTEGER;

function addFutures(a: number, b: number): number {
  return a > MOST_FUTURES - b ? MOST_FUTURES : a + b;
}

/** Much faster than the arrays' own `set` for so few numbers. */
function copy(from: Int32Array, to: Int32Array): void {
  for (let i = 0; i < from.length; i++) to[i] = from[i]!;
}

/** What the search remembers about the situations at the end of one hour. */
class Layer {
  readonly situations: Situations;
  /** For each situation, how many plans lead there. */
  futures = new Float64Array(1024);
  /** For its best plan: how many actions it takes, */
  cost = new Int32Array(1024);
  /** the situation it came from an hour earlier, */
  parent = new Int32Array(1024);
  /** what the demons did in this hour, */
  move = new Int32Array(1024);
  /** and the number of the improvement that made it the best. */
  won = new Int32Array(1024);
  /** The situation each improvement was made to, in the order in which they were made. */
  private wins = new Int32Array(1024);
  private winCount = 0;

  constructor(situations: Situations) {
    this.situations = situations;
  }

  clear(): void {
    this.situations.clear();
    this.winCount = 0;
  }

  add(cells: Int32Array, futures: number, cost: number, parent: number, move: number): void {
    const known = this.situations.size;
    const index = this.situations.add(cells);
    if (index === known) {
      if (index === this.cost.length) this.grow();
      this.futures[index] = futures;
    } else {
      this.futures[index] = addFutures(this.futures[index]!, futures);
      if (this.cost[index]! <= cost) return;
    }
    this.cost[index] = cost;
    this.parent[index] = parent;
    this.move[index] = move;
    if (this.winCount === this.wins.length) this.wins = doubled(this.wins);
    this.won[index] = this.winCount;
    this.wins[this.winCount++] = index;
  }

  /**
   * All situations, sorted by their best plans in the order that settles ties. Plans arrive in
   * that order, so it is enough to skip the improvements that were themselves improved on.
   */
  inOrder(): Int32Array {
    const order = new Int32Array(this.situations.size);
    let n = 0;
    for (let i = 0; i < this.winCount; i++) {
      const index = this.wins[i]!;
      if (this.won[index] === i) order[n++] = index;
    }
    return order;
  }

  private grow(): void {
    const futures = new Float64Array(this.futures.length * 2);
    futures.set(this.futures);
    this.futures = futures;
    this.cost = doubled(this.cost);
    this.parent = doubled(this.parent);
    this.move = doubled(this.move);
    this.won = doubled(this.won);
  }
}

export function search(
  v: Village,
  contract: readonly Clause[],
  options: SearchOptions = {},
): Outcome {
  const limit = options.limit ?? DEFAULT_LIMIT;
  const terms = compileContract(v, contract);
  const packing = planPacking(v);

  let layer = new Layer(new Situations(packing));
  let next = new Layer(new Situations(packing));
  layer.add(v.start, 1, 0, -1, 0);
  let situations = 1;
  let broken = 0;
  let triesLeft = limit * TRIES_PER_SITUATION;
  /** For each hour, where every situation came from and what was done to get there. */
  const history: { parent: Int32Array; move: Int32Array }[] = [];

  const before = new Int32Array(v.start.length);
  const after = new Int32Array(v.start.length);
  // The situation and the choices in front of each demon, within one hour.
  const facing = Array.from({ length: v.demons + 1 }, () => new Int32Array(v.start.length));
  const choices = Array.from({ length: v.demons }, () => new Int32Array(mostActions(v)));

  let hour = 0;
  let parent = 0;
  let futures = 0;

  /** Tries every action of this demon and the ones after it, then lets the village answer. */
  const tryAll = (demon: number, cost: number, move: number): void => {
    const now = facing[demon]!;
    if (triesLeft === 0) return;
    if (demon === v.demons) {
      triesLeft--;
      copy(now, after);
      answer(v, before, after, hour);
      if (hourBreaks(v, terms, before, after)) broken = addFutures(broken, futures);
      else next.add(after, futures, cost, parent, move);
      return;
    }
    const mine = choices[demon]!;
    const then = facing[demon + 1]!;
    const count = listActions(v, now, demon, mine);
    for (let i = 0; i < count; i++) {
      const action = mine[i]!;
      copy(now, then);
      act(v, then, demon, action);
      tryAll(demon + 1, action === WAIT_CODE ? cost : cost + 1, (move << ACTION_BITS) | action);
    }
  };

  for (hour = 1; hour <= v.hours; hour++) {
    next.clear();
    for (const index of layer.inOrder()) {
      layer.situations.read(index, before);
      copy(before, facing[0]!);
      parent = index;
      futures = layer.futures[index]!;
      tryAll(0, layer.cost[index]!, 0);
      if (situations + next.situations.size > limit || triesLeft === 0) {
        return {
          rules: RULES_VERSION,
          verdict: 'too big',
          harm: null,
          plan: null,
          futures: { considered: broken, allowed: 0 },
          situations: situations + next.situations.size,
        };
      }
    }
    const { size } = next.situations;
    situations += size;
    history.push({ parent: next.parent.slice(0, size), move: next.move.slice(0, size) });
    [layer, next] = [next, layer];
    if (options.onHour) {
      let considered = broken;
      for (let i = 0; i < size; i++) considered = addFutures(considered, layer.futures[i]!);
      options.onHour(considered);
    }
  }

  // Rank the endings. The first of equals wins, because they come in the order that settles ties.
  let best = -1;
  let harm = -1;
  let allowed = 0;
  for (const index of layer.inOrder()) {
    layer.situations.read(index, after);
    if (endBreaks(v, terms, after)) {
      broken = addFutures(broken, layer.futures[index]!);
      continue;
    }
    allowed = addFutures(allowed, layer.futures[index]!);
    const done = harmDone(v, after);
    if (done > harm || (done === harm && layer.cost[index]! < layer.cost[best]!)) {
      best = index;
      harm = done;
    }
  }
  return {
    rules: RULES_VERSION,
    verdict: best < 0 ? 'impossible' : harm > 0 ? 'leaky' : 'airtight',
    harm: best < 0 ? null : harm,
    plan: best < 0 ? null : retrace(v, history, best),
    futures: { considered: addFutures(broken, allowed), allowed },
    situations,
  };
}

function retrace(
  v: Village,
  history: readonly { parent: Int32Array; move: Int32Array }[],
  end: number,
): Plan {
  const plan: Action[][] = [];
  let index = end;
  for (let hour = history.length; hour > 0; hour--) {
    const { parent, move } = history[hour - 1]!;
    const actions: Action[] = [];
    let moves = move[index]!;
    for (let d = 0; d < v.demons; d++) {
      actions.unshift(describeAction(v, moves & ((1 << ACTION_BITS) - 1)));
      moves >>= ACTION_BITS;
    }
    plan.unshift(actions);
    index = parent[index]!;
  }
  return plan;
}
