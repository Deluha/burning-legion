/** Carries out one plan and tells what happened, for the performance and the margin notes. */
import { encodeAction, listActions, mostActions, type Plan } from './actions.ts';
import { Recorder, type VillageEvent } from './events.ts';
import { act, answer } from './rules.ts';
import { BURNING, SHEEP, UNTOUCHED, WHOLE, type Village } from './village.ts';

/** The village at one moment, by name. */
export interface Situation {
  readonly demons: readonly string[];
  readonly places: Readonly<Record<string, 'untouched' | 'burning' | 'burnt'>>;
  /** The dead have no place. */
  readonly people: Readonly<Record<string, Living>>;
  /** Null if the village has no wolf. */
  readonly wolf: Living | null;
  /** Null if the village has no crown. */
  readonly crown: Crown | null;
  readonly tolled: boolean;
}

export type Living =
  | { readonly is: 'human' | 'wolf' | 'sheep'; readonly at: string }
  | { readonly is: 'dead' }
  /** A wolf that has become a sheep. Nothing depends on where it goes. */
  | { readonly is: 'sheep'; readonly at?: never };

export type Crown =
  | { readonly is: 'lying'; readonly at: string }
  | { readonly is: 'carried'; readonly demon: number }
  | { readonly is: 'worn' };

export interface Story {
  readonly events: readonly VillageEvent[];
  /** The village at the start, and at the end of every hour. */
  readonly situations: readonly Situation[];
}

export class PlanError extends Error {
  override readonly name = 'PlanError';
}

/**
 * Tells what happens if the demons do this. They wait in any hour the plan leaves out, so an
 * empty plan in a village without demons is an ordinary day.
 */
export function tell(v: Village, plan: Plan): Story {
  const { events, cells } = carryOut(v, plan);
  return { events, situations: cells.map((s) => describeSituation(v, s)) };
}

/** Like `tell`, with every situation still in the form the rules and clauses work on. */
export function carryOut(
  v: Village,
  plan: Plan,
): { events: readonly VillageEvent[]; cells: readonly Int32Array[] } {
  if (plan.length > v.hours) {
    throw new PlanError(`the plan has ${plan.length} hours, but the pact has ${v.hours}`);
  }
  const rec = new Recorder(v);
  const cells = [v.start.slice()];
  const choices = new Int32Array(mostActions(v));
  for (let hour = 1; hour <= v.hours; hour++) {
    const before = cells[hour - 1]!;
    const s = before.slice();
    rec.hour = hour;
    const actions = plan[hour - 1] ?? [];
    if (actions.length > v.demons) {
      throw new PlanError(`hour ${hour} has ${actions.length} actions for ${v.demons} demons`);
    }
    for (let d = 0; d < v.demons; d++) {
      const action = actions[d] ?? { do: 'wait' };
      const code = encodeAction(v, action);
      const count = listActions(v, s, d, choices);
      if (!choices.subarray(0, count).includes(code)) {
        throw new PlanError(`in hour ${hour} the demon can't ${Object.values(action).join(' ')}`);
      }
      act(v, s, d, code, rec);
    }
    answer(v, before, s, hour, rec);
    cells.push(s);
  }
  return { events: rec.events, cells };
}

function describeSituation(v: Village, s: Int32Array): Situation {
  const living = (form: number, at: number, whole: 'human' | 'wolf'): Living =>
    form === WHOLE ? { is: whole, at: v.placeIds[at]! }
    : form !== SHEEP ? { is: 'dead' }
    : whole === 'human' ? { is: 'sheep', at: v.placeIds[at]! }
    : { is: 'sheep' };
  const crown = s[v.crownCell]!;
  return {
    demons: Array.from({ length: v.demons }, (_, d) => v.placeIds[s[v.demonCell + d]!]!),
    places: Object.fromEntries(
      v.placeIds.map((id, p) => {
        const fire = s[v.fireCell + p];
        return [id, fire === UNTOUCHED ? 'untouched' : fire === BURNING ? 'burning' : 'burnt'];
      }),
    ),
    people: Object.fromEntries(
      v.personIds.map((id, i) => [
        id,
        living(s[v.formCell + 2 * i]!, s[v.atCell + 2 * i]!, 'human'),
      ]),
    ),
    wolf: v.den === null ? null : living(s[v.wolfFormCell]!, s[v.wolfAtCell]!, 'wolf'),
    crown:
      v.owner === null ? null
      : crown === v.crownWorn ? { is: 'worn' }
      : crown >= v.crownHeld ? { is: 'carried', demon: crown - v.crownHeld }
      : { is: 'lying', at: v.placeIds[crown]! },
    tolled: s[v.tolledCell] === 1,
  };
}
