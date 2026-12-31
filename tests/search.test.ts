import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  ClauseError, compileVillage, RULES_VERSION, search, tell, VillageError,
  type Action, type Clause, type Plan, type Village, type VillageData, type VillageEvent,
} from '../engine/index.ts';
import { describeAction, listActions, mostActions, WAIT_CODE } from '../engine/actions.ts';
import { compileContract, endBreaks, hourBreaks } from '../engine/clauses.ts';
import { act, answer, harmDone } from '../engine/rules.ts';
import {
  ALL_CLAUSES, altar, king, kneel, noFire, thorns, thornsData, thornsWith, tolls, wolfStays,
} from './support.ts';

const noRoof = noFire('no roof');

/** Contracts that look random but are the same every time. */
function someContracts(count: number, mostClauses: number): Clause[][] {
  let seed = 20261231;
  const below = (n: number) => {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
    return (seed >> 8) % n;
  };
  return Array.from({ length: count }, () =>
    Array.from({ length: below(mostClauses + 1) }, () => ALL_CLAUSES[below(ALL_CLAUSES.length)]![1]),
  );
}

/** The same answer as `search`, by walking through every single plan without merging any. */
function bruteForce(v: Village, contract: readonly Clause[]) {
  const terms = compileContract(v, contract);
  let best: { harm: number; cost: number; moves: number[] } | null = null;
  let considered = 0;
  let allowed = 0;
  const moves: number[] = [];

  const visit = (before: Int32Array, hour: number, cost: number): void => {
    if (hour > v.hours) {
      considered++;
      if (endBreaks(v, terms, before)) return;
      allowed++;
      const harm = harmDone(v, before);
      // Plans are visited in the order that settles ties, so an equal one never replaces the best.
      if (!best || harm > best.harm || (harm === best.harm && cost < best.cost)) {
        best = { harm, cost, moves: [...moves] };
      }
      return;
    }
    const everyDemon = (now: Int32Array, demon: number, soFar: number): void => {
      if (demon === v.demons) {
        const after = now.slice();
        answer(v, before, after, hour);
        if (hourBreaks(v, terms, before, after)) considered++;
        else visit(after, hour + 1, soFar);
        return;
      }
      const choices = new Int32Array(mostActions(v));
      const count = listActions(v, now, demon, choices);
      for (const action of choices.subarray(0, count)) {
        const then = now.slice();
        act(v, then, demon, action);
        moves.push(action);
        everyDemon(then, demon + 1, action === WAIT_CODE ? soFar : soFar + 1);
        moves.pop();
      }
    };
    everyDemon(before, 0, cost);
  };
  visit(v.start, 1, 0);

  const found = best as { harm: number; cost: number; moves: number[] } | null;
  const actions = found?.moves.map((code) => describeAction(v, code));
  return {
    harm: found?.harm ?? null,
    plan: actions
      ? Array.from({ length: v.hours }, (_, h) => actions.slice(h * v.demons, (h + 1) * v.demons))
      : null,
    futures: { considered, allowed },
  };
}

const actionsIn = (plan: Plan): Action[] => plan.flat().filter((action) => action.do !== 'wait');

describe('the search', () => {
  it('finds the same plan and counts the same futures as trying every plan one by one', () => {
    // Short pacts in which the bell still tolls, so that every clause can matter.
    const short = thornsWith({ hours: 5, bell: { ...thornsData.bell!, hour: 2 } });
    const pair = thornsWith({
      hours: 3,
      bell: { ...thornsData.bell!, hour: 1 },
      demons: { ...thornsData.demons, count: 2 },
    });
    // Here the crown is within reach, so that contracts about it can be kept.
    const near = thornsWith({
      hours: 5,
      bell: { ...thornsData.bell!, hour: 2 },
      crown: { at: 'square', owner: 'child' },
    });
    for (const village of [short, pair, near]) {
      for (const contract of [[], [altar], [king], ...someContracts(25, 4)]) {
        const { harm, plan, futures } = search(village, contract);
        expect({ harm, plan, futures }, JSON.stringify(contract)).toEqual(bruteForce(village, contract));
      }
    }
  });

  it('gives the same plan whatever the order of the clauses', () => {
    for (const contract of someContracts(20, 5)) {
      expect(search(thorns, contract.toReversed())).toEqual(search(thorns, contract));
      expect(search(thorns, [...contract, ...contract])).toEqual(search(thorns, contract));
    }
  });

  it('does what its plan says', () => {
    for (const contract of [[], [altar], [altar, noRoof], [king, kneel(4)]]) {
      const { plan, harm } = search(thorns, contract);
      const { people, places, crown } = tell(thorns, plan!).situations.at(-1)!;
      const dead = Object.values(people).filter(({ is }) => is === 'dead').length;
      const sheep = Object.values(people).filter(({ is }) => is === 'sheep').length;
      const roofs = ['keep', 'mill', 'belfry', 'chapel'].filter((p) => places[p] !== 'untouched').length;
      const kept = crown!.is === 'worn' || (crown!.is === 'lying' && crown!.at === 'chapel');
      expect(10 * dead + 6 * sheep + 5 * roofs + (kept ? 0 : 20)).toBe(harm);
    }
  });

  it('does nothing it could leave out', () => {
    // With nothing to gain, the demon does nothing at all.
    const harmless = thornsWith({ harm: { death: 0, sheep: 0, roof: 0, crownLost: 0 } });
    const { verdict, plan } = search(harmless, []);
    expect(verdict).toBe('airtight');
    expect(actionsIn(plan!)).toEqual([]);
  });

  it('counts every plan as allowed when there is no contract', () => {
    const { futures } = search(thorns, []);
    expect(futures.allowed).toBe(futures.considered);
    expect(futures.allowed).toBeGreaterThan(1_000_000);
  });

  it('gives up at the limit', () => {
    const { situations } = search(thorns, []);
    expect(search(thorns, [], { limit: situations }).verdict).toBe('leaky');
    expect(search(thorns, [], { limit: situations - 1 })).toMatchObject({
      verdict: 'too big', harm: null, plan: null,
    });
  });
});

describe('the same input always gives the same plan', () => {
  // These plans were written down once. If one of them changes, raise the rules version, prove
  // every level again and only then update them. The automatic checks compare them on several
  // systems, so they also show that every machine agrees.
  it.each([
    ['no contract', []],
    ['altar', [altar]],
    ['altar and roofs', [altar, noRoof]],
    ['king and four', [king, kneel(4)]],
    ['airtight', [king, kneel(4), noRoof]],
  ] as [string, Clause[]][])('%s', (_, contract) => {
    const { plan } = search(thorns, contract);
    expect({
      rules: RULES_VERSION,
      plan: plan!.map(([action]) => Object.values(action!).join(' ')),
    }).toMatchSnapshot();
  });

  it('for a hundred other contracts', () => {
    const outcomes = someContracts(100, 5).map((contract) => search(thorns, contract));
    const digest = createHash('sha256').update(JSON.stringify(outcomes)).digest('hex');
    expect({ rules: RULES_VERSION, digest }).toMatchSnapshot();
  });
});

describe('causes', () => {
  const chain = (v: Village, plan: Plan, subject: string, kind: string): string[] => {
    const { events } = tell(v, plan);
    const lines: string[] = [];
    let index: number | null = events.findIndex((e) => e.subject === subject && e.kind === kind);
    expect(index, `${subject} ${kind}`).toBeGreaterThanOrEqual(0);
    while (index !== null) {
      const event: VillageEvent = events[index]!;
      lines.push(`${event.hour}: ${event.subject} ${event.kind} (${event.by})`);
      index = event.cause;
    }
    return lines;
  };
  const alone = (...actions: Action[]): Plan => actions.map((action) => [action]);
  const burnWood = alone({ do: 'walk', to: 'wood' }, { do: 'light' });

  it('always point to an earlier event', () => {
    for (const contract of someContracts(30, 3)) {
      const { plan } = search(thorns, contract);
      if (!plan) continue;
      const { events } = tell(thorns, plan);
      events.forEach(({ cause, by, hour }, i) => {
        if (by === 'demon') return;
        if (by === 'wolf' || by === 'fire' || by === 'bell') expect(cause).not.toBeNull();
        if (cause === null) return;
        expect(cause).toBeLessThan(i);
        expect(events[cause]!.hour).toBeLessThanOrEqual(hour);
      });
    }
  });

  it('lead from a death back to the fire that let the wolf out', () => {
    expect(chain(thorns, burnWood, 'child', 'dies')).toEqual([
      '3: child dies (wolf)',
      '2: wolf flees (fire)',
      '2: wood catches fire (demon)',
    ]);
  });

  it('lead from one fire to another', () => {
    expect(chain(thorns, burnWood, 'miller', 'flees')).toEqual([
      '3: miller flees (fire)',
      '3: mill catches fire (fire)',
      '2: wood catches fire (demon)',
    ]);
  });

  it('say why the bell stayed silent', () => {
    const inBelfry = (...actions: Action[]) => alone({ do: 'walk', to: 'belfry' }, ...actions);
    const why = (plan: Plan) => chain(thorns, plan, 'bell', 'stays silent')[1];
    expect(why(inBelfry({ do: 'slay', who: 'ringer' }))).toBe('2: ringer dies (demon)');
    expect(why(inBelfry({ do: 'turn', who: 'ringer' }))).toBe('2: ringer becomes a sheep (demon)');
    expect(why(inBelfry({ do: 'light' }))).toBe('2: ringer flees (fire)');
  });

  it('tell an ordinary day', () => {
    const events = tell(thornsWith({ demons: { ...thornsData.demons, count: 0 } }), []).events;
    expect(events.map((e) => `${e.hour}: ${e.subject} ${e.kind} (${e.by})`)).toEqual([
      '8: bell tolls (habit)',
      '9: king walks (bell)',
      '9: miller walks (bell)',
      '9: ringer walks (bell)',
      '9: child walks (bell)',
      '10: king walks (bell)',
      '10: miller walks (bell)',
      '10: ringer walks (bell)',
    ]);
  });
});

describe('villages that make no sense', () => {
  const { places, demons } = thornsData;
  it.each<[string, Partial<VillageData>, RegExp]>([
    ['an unknown place', { square: 'plaza' }, /no place called "plaza"/],
    ['an unknown person', { crown: { at: 'wood', owner: 'queen' } }, /nobody called "queen"/],
    ['a name used twice', { people: [{ id: 'king', at: 'keep' }, { id: 'king', at: 'mill' }] }, /"king" is used twice/],
    ['a reserved name', { people: [{ id: 'everyone', at: 'keep' }] }, /"everyone" can't be used/],
    ['a one-way link', { places: places.map((p) => (p.id === 'keep' ? { ...p, links: [] } : p)) }, /not the other way/],
    ['a burning square', { places: places.map((p) => (p.id === 'square' ? { ...p, burns: true } : p)) }, /square must not/],
    ['a place out of reach', { places: [...places, { id: 'isle', links: [] }] }, /no way from/],
    ['too many demons', { demons: { ...demons, count: 4 } }, /number of demons/],
    ['half an hour', { hours: 9.5 }, /number of hours/],
    ['harm that is a fraction', { harm: { ...thornsData.harm, roof: 0.5 } }, /harm for roof/],
    ['a bell after the end', { bell: { ...thornsData.bell!, hour: 11 } }, /bell's hour/],
  ])('refuses %s', (_, changes, message) => {
    expect(() => thornsWith(changes)).toThrow(VillageError);
    expect(() => thornsWith(changes)).toThrow(message);
  });

  it('accepts one without a wolf, a crown or a bell, but no clauses about them', () => {
    const { hours, square, chapel, people, harm } = thornsData;
    const bare = compileVillage({ hours, places, square, chapel, people, demons, harm });
    expect(search(bare, []).verdict).toBe('leaky');
    expect(tell(bare, []).situations.at(-1)).toMatchObject({ wolf: null, crown: null, tolled: false });
    for (const clause of [altar, king, tolls, wolfStays]) {
      expect(() => search(bare, [clause])).toThrow(ClauseError);
    }
  });

  it.each<[string, unknown]>([
    ['person', kneel('queen')],
    ['number', kneel(1.5)],
    ['place', noFire('moon')],
    ['kind', { kind: 'nonsense' }],
    ['moment', { kind: 'crown worn', when: 'pigs fly' }],
  ])('refuses clauses with an unknown %s', (_, clause) => {
    expect(() => search(thorns, [clause as Clause])).toThrow(ClauseError);
  });
});
