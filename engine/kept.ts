/** Explains how a plan kept each clause. The margin notes are written from this. */
import type { Plan } from './actions.ts';
import { compileContract, endBreaks, hourBreaks, type Clause } from './clauses.ts';
import type { VillageEvent } from './events.ts';
import { carryOut } from './story.ts';
import { DEAD, WHOLE, type Village } from './village.ts';

export type How =
  /** What it asks for was done, or what it forbids was left undone. */
  | 'obeyed'
  /** Its moment never came (rule of reading 1). */
  | 'never came'
  /** Those it would have been about no longer fitted its description (rules 2 and 3). */
  | 'no longer fits'
  /** It binds only the demon, and the wolf or the fire did the deed (rule 4). */
  | 'someone else'
  /** It wasn't kept. This never happens to a plan the search found. */
  | 'broken';

export interface Kept {
  readonly how: How;
  /**
   * The events that show it, as their numbers in the story, earliest first. A clause that was
   * obeyed because nothing happened has none.
   */
  readonly events: readonly number[];
}

/** Which of these clauses the plan breaks, as their numbers in the list. */
export function brokenBy(v: Village, clauses: readonly Clause[], plan: Plan): number[] {
  return breaks(v, clauses, carryOut(v, plan).cells);
}

/** How each clause of the contract was kept, in the contract's order. */
export function explain(v: Village, contract: readonly Clause[], plan: Plan): Kept[] {
  const { events, cells } = carryOut(v, plan);
  const broken = breaks(v, contract, cells);
  return contract.map((clause, i) =>
    broken.includes(i) ? { how: 'broken', events: [] } : howKept(v, clause, events, cells),
  );
}

function breaks(v: Village, clauses: readonly Clause[], cells: readonly Int32Array[]): number[] {
  const broken: number[] = [];
  clauses.forEach((clause, i) => {
    const terms = compileContract(v, [clause]);
    const inSomeHour = cells.some((after, hour) => hour > 0 && hourBreaks(v, terms, cells[hour - 1]!, after));
    if (inSomeHour || endBreaks(v, terms, cells.at(-1)!)) broken.push(i);
  });
  return broken;
}

function howKept(
  v: Village,
  clause: Clause,
  events: readonly VillageEvent[],
  cells: readonly Int32Array[],
): Kept {
  const which = (test: (event: VillageEvent) => boolean): number[] =>
    events.flatMap((event, i) => (test(event) ? [i] : []));
  const kept = (how: How, shown: readonly number[] = []): Kept => ({ how, events: shown });
  const end = cells.at(-1)!;
  /** Whether this person is still a living human when the pact ends. */
  const human = (i: number): boolean => end[v.formCell + 2 * i] === WHOLE;
  /**
   * Whatever ended somebody's time as a human, or the wolf's as a wolf. Someone turned and killed
   * within one hour has died but not changed, so that takes both events.
   */
  const lost = (test: (who: string) => boolean): number[] => {
    const hours = new Map<string, number>();
    return which(({ kind, subject, hour }) => {
      if ((kind !== 'dies' && kind !== 'becomes a sheep') || !test(subject)) return false;
      if (!hours.has(subject)) hours.set(subject, hour);
      return hours.get(subject) === hour;
    });
  };
  const isPerson = (who: string): boolean => v.personIds.includes(who);
  const wolfGone = v.den === null || end[v.wolfFormCell] !== WHOLE;

  if ('when' in clause && clause.when === 'bell tolls') {
    const toll = events.findIndex(({ kind }) => kind === 'tolls');
    if (toll < 0) return kept('never came', which(({ kind }) => kind === 'stays silent'));
    // Judged when the bell tolled, so only what happened up to then can show it.
    const { hour } = events[toll]!;
    const past = howKept(
      v,
      { ...clause, when: 'pact ends' },
      events.filter((event) => event.hour <= hour),
      cells.slice(0, hour + 1),
    );
    return kept(past.how, [...new Set([...past.events, toll])].sort((a, b) => a - b));
  }

  switch (clause.kind) {
    case 'crown on altar':
      return kept('obeyed', which(({ kind }) => kind === 'sets crown down').slice(-1));
    case 'crown worn':
      return kept('obeyed', which(({ kind }) => kind === 'is crowned'));
    case 'kneel': {
      if (clause.who === 'everyone' && !v.personIds.some((_, i) => human(i))) {
        return kept('no longer fits', lost(isPerson));
      }
      const { who } = clause;
      const chapel = v.placeIds[v.chapel];
      const kneels = (name: string): boolean => {
        const i = v.personIds.indexOf(name);
        return i >= 0 && human(i) && end[v.atCell + 2 * i] === v.chapel;
      };
      // The last time each of them came in, which leaves out anyone who was there all along.
      const arrivals = which(
        ({ subject, place, from }) =>
          place === chapel && from !== undefined && kneels(subject) && (!isPerson(String(who)) || subject === who),
      );
      const last = arrivals.filter(
        (n, i) => !arrivals.slice(i + 1).some((m) => events[m]!.subject === events[n]!.subject),
      );
      // "Everyone" doesn't miss those who are no longer human, so show what became of them too.
      const missing = who === 'everyone' ? lost(isPerson) : [];
      return kept('obeyed', [...missing, ...last].sort((x, y) => x - y));
    }
    case 'spare': {
      const { who, from } = clause;
      if (who === 'wolf') {
        return wolfGone ? kept('no longer fits', lost((name) => name === 'wolf')) : kept('obeyed');
      }
      const person = v.personIds.indexOf(who);
      if (person >= 0) {
        return human(person) ? kept('obeyed') : kept('no longer fits', lost((name) => name === who));
      }
      // A sheep that died was no longer "no one", so show what became of it from the start.
      const deadSheep = from === 'die' && who === 'no one'
        ? v.personIds.filter((_, i) => end[v.formCell + 2 * i] === DEAD)
        : [];
      if (deadSheep.length > 0) {
        return kept('no longer fits', which(
          ({ kind, subject }) => (kind === 'dies' || kind === 'becomes a sheep') && deadSheep.includes(subject),
        ));
      }
      const living = who === 'nothing living';
      const someoneLeft = v.personIds.some((_, i) =>
        living && from === 'die' ? end[v.formCell + 2 * i] !== DEAD : human(i),
      );
      if (someoneLeft || (living && !wolfGone)) return kept('obeyed');
      return kept('no longer fits', lost((name) => isPerson(name) || (living && name === 'wolf')));
    }
    case 'no fire':
      return kept('obeyed');
    case 'bell tolls':
      return kept('obeyed', which(({ kind }) => kind === 'tolls'));
    case 'wolf stays':
      return wolfGone ? kept('no longer fits', lost((name) => name === 'wolf')) : kept('obeyed');
    case 'keep out': {
      const deeds = which(
        ({ kind, place, by }) =>
          place === clause.where &&
          ((by === 'wolf' && (kind === 'walks' || kind === 'dies')) ||
            (by === 'fire' && (kind === 'catches fire' || kind === 'dies'))),
      );
      return deeds.length > 0 ? kept('someone else', deeds) : kept('obeyed');
    }
  }
}
