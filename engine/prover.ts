/**
 * Finds the cheapest airtight contract, and the reason why a contract is impossible.
 *
 * Both work the same way. Every plan the demon has shown so far breaks certain clauses. An
 * airtight contract has to include one of them for every harmful plan, and a clash has to
 * include one of them for every plan. So propose the cheapest set that does, let the search
 * attack it, learn from the plan it finds, and repeat until it finds none.
 */
import type { Clause } from './clauses.ts';
import { cheapestCover, TooManySteps, type Steps } from './cover.ts';
import { brokenBy } from './kept.ts';
import { search, type SearchOptions } from './search.ts';
import { RULES_VERSION } from './version.ts';
import type { Village } from './village.ts';
import { contractWords, type Sentence } from './wording.ts';

export interface ProveOptions extends SearchOptions {
  /**
   * Find every airtight contract of up to this many words, instead of only the cheapest. A
   * contract that is still airtight without one of its clauses is left out.
   */
  readonly within?: number;
  /** Give up after this many searches, so that a bad level can't hang the page. */
  readonly searches?: number;
}

export interface Proof {
  readonly rules: number;
  /**
   * Airtight contracts, the cheapest first. Without `within`, these are all the cheapest ones.
   * If there are none, no contract these sentences can make is airtight.
   */
  readonly contracts: readonly (readonly Sentence[])[];
  /** False if it gave up. Then there may be more contracts than these. */
  readonly complete: boolean;
  /** How often the demon was set on a contract. */
  readonly searches: number;
}

export const MOST_SEARCHES = 2_000;
const MOST_STEPS = 5_000_000;

/** Thrown when a search is too big or there are too many of them. */
class GaveUp extends Error {}

/** Sets the demon on one contract after another, and remembers what its plans break. */
class Demon {
  /** For every plan seen, the clauses it breaks. */
  readonly plans: number[][] = [];
  /** The same for every harmful plan. */
  readonly harmful: number[][] = [];
  readonly steps: Steps = { left: MOST_STEPS };
  searches = 0;
  private readonly v: Village;
  private readonly clauses: readonly Clause[];
  private readonly options: ProveOptions;

  constructor(v: Village, clauses: readonly Clause[], options: ProveOptions) {
    this.v = v;
    this.clauses = clauses;
    this.options = options;
  }

  attack(contract: readonly number[]): 'leaky' | 'airtight' | 'impossible' {
    if (this.searches >= (this.options.searches ?? MOST_SEARCHES)) throw new GaveUp();
    this.searches++;
    const { verdict, plan } = search(this.v, contract.map((i) => this.clauses[i]!), this.options);
    if (verdict === 'too big') throw new GaveUp();
    if (plan) {
      const broken = brokenBy(this.v, this.clauses, plan);
      this.plans.push(broken);
      if (verdict === 'leaky') this.harmful.push(broken);
    }
    return verdict;
  }

  /** The fewest clauses of the contract that can't all be kept, or null if they all can. */
  clash(contract: readonly number[]): number[] | null {
    const ones = this.clauses.map(() => 1);
    for (;;) {
      const known = this.plans.map((broken) => broken.filter((i) => contract.includes(i)));
      const suspects = cheapestCover(ones, known, [], contract.length, this.steps);
      if (!suspects || this.attack(suspects) === 'impossible') return suspects;
    }
  }
}

/** Runs `work`, and returns whether it got to the end. */
function finishes(work: () => void): boolean {
  try {
    work();
    return true;
  } catch (error) {
    if (error instanceof GaveUp || error instanceof TooManySteps) return false;
    throw error;
  }
}

export function prove(
  v: Village,
  sentences: readonly Sentence[],
  options: ProveOptions = {},
): Proof {
  const demon = new Demon(v, sentences.map(({ clause }) => clause), options);
  const costs = sentences.map(({ words }) => words);
  const contracts: Sentence[][] = [];
  // Adding clauses to an impossible contract doesn't help, and to an airtight one is a waste.
  const pointless: number[][] = [];
  let most = options.within ?? costs.reduce((sum, cost) => sum + cost, 0);

  const complete = finishes(() => {
    for (;;) {
      const proposal = cheapestCover(costs, demon.harmful, pointless, most, demon.steps);
      if (!proposal) return;
      const verdict = demon.attack(proposal);
      if (verdict === 'impossible') pointless.push(demon.clash(proposal)!);
      if (verdict !== 'airtight') continue;
      const contract = proposal.map((i) => sentences[i]!);
      contracts.push(contract);
      pointless.push(proposal);
      if (options.within === undefined) most = contractWords(contract);
    }
  });
  return { rules: RULES_VERSION, contracts, complete, searches: demon.searches };
}

export type Clash =
  /** The smallest set of clauses that contradict each other, as their numbers in the contract. */
  | readonly number[]
  /** A search reached its limit, so nothing is known. */
  | 'too big'
  /** The contract can be kept. */
  | null;

/** Why a contract is impossible. */
export function findClash(
  v: Village,
  contract: readonly Clause[],
  options: ProveOptions = {},
): Clash {
  const demon = new Demon(v, contract, options);
  let clash: Clash = null;
  const complete = finishes(() => {
    clash = demon.clash(contract.map((_, i) => i));
  });
  return complete ? clash : 'too big';
}
