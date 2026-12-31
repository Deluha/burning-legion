/** The puzzle inside the prover and inside the search for clashes. */

export class TooManySteps extends Error {
  override readonly name = 'TooManySteps';
}

export interface Steps {
  left: number;
}

/**
 * The cheapest choice of members that includes at least one member of every set in `include`,
 * and doesn't hold any set in `avoid` completely. Null if there is none that costs at most
 * `most`. Among equals, the same one every time. Costs are whole numbers from 1.
 */
export function cheapestCover(
  costs: readonly number[],
  include: readonly (readonly number[])[],
  avoid: readonly (readonly number[])[],
  most: number,
  steps: Steps,
): number[] | null {
  const chosen = costs.map(() => false);
  const banned = costs.map(() => false);
  let best: number[] | null = null;
  let toBeat = most;

  const visit = (cost: number): void => {
    if (steps.left-- <= 0) throw new TooManySteps('there are too many combinations to try');
    if (avoid.some((set) => set.every((i) => chosen[i]!))) return;

    // Sets that share no member each need a member of their own, so their costs add up.
    let atLeast = cost;
    const counted = new Set<number>();
    let tightest: number[] | null = null;
    for (const set of include) {
      if (set.some((i) => chosen[i]!)) continue;
      const open = set.filter((i) => !banned[i]!);
      if (open.length === 0) return;
      if (!tightest || open.length < tightest.length) tightest = open;
      if (open.some((i) => counted.has(i))) continue;
      open.forEach((i) => counted.add(i));
      atLeast += open.reduce((least, i) => Math.min(least, costs[i]!), costs[open[0]!]!);
    }
    if (atLeast > toBeat) return;
    if (!tightest) {
      best = chosen.flatMap((yes, i) => (yes ? [i] : []));
      toBeat = cost - 1;
      return;
    }
    // Once everything with a member has been tried, the rest can do without it.
    const options = tightest.sort((a, b) => costs[a]! - costs[b]! || a - b);
    for (const i of options) {
      chosen[i] = true;
      visit(cost + costs[i]!);
      chosen[i] = false;
      banned[i] = true;
    }
    for (const i of options) banned[i] = false;
  };
  visit(0);
  return best;
}
