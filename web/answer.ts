/** What the demon makes of a contract: everything the book shows after sealing. */
import {
  compileVillage, explain, findClash, search, tell,
  type Clash, type Clause, type Kept, type Story, type Verdict, type VillageData,
} from '../engine/index.ts';

export interface Question {
  readonly village: VillageData;
  readonly clauses: readonly Clause[];
}

export interface Answer {
  readonly verdict: Verdict;
  readonly harm: number | null;
  readonly considered: number;
  /** What the demon does, and how that keeps each clause. Null if it has no plan. */
  readonly plan: { readonly story: Story; readonly kept: readonly Kept[] } | null;
  /** Why the contract is impossible. Null if it isn't. */
  readonly clash: Clash;
}

export function answer({ village, clauses }: Question, onHour: (considered: number) => void): Answer {
  const v = compileVillage(village);
  const { verdict, harm, plan, futures } = search(v, clauses, { onHour });
  return {
    verdict,
    harm,
    considered: futures.considered,
    plan: plan && { story: tell(v, plan), kept: explain(v, clauses, plan) },
    clash: verdict === 'impossible' ? findClash(v, clauses) : null,
  };
}
