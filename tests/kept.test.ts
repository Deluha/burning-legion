import { describe, expect, it } from 'vitest';
import {
  brokenBy, explain, search, tell, type Action, type Clause, type Plan, type Village,
} from '../engine/index.ts';
import {
  ALL_CLAUSES, altar, bell, keepOut, king, kneel, noFire, spare, thorns, tolls, twoDemons, wolfStays,
} from './support.ts';

const wait: Action = { do: 'wait' };
const light: Action = { do: 'light' };
const walk = (to: string): Action => ({ do: 'walk', to });
const slay = (who: string): Action => ({ do: 'slay', who });
const turn = (who: string): Action => ({ do: 'turn', who });
const alone = (...actions: Action[]): Plan => actions.map((action) => [action]);

/** How one clause was kept, with the events written out. */
function how(clause: Clause, plan: Plan, v: Village = thorns): [string, ...string[]] {
  const [kept] = explain(v, [clause], plan);
  const { events } = tell(v, plan);
  return [
    kept!.how,
    ...kept!.events.map((n) => `${events[n]!.hour}: ${events[n]!.subject} ${events[n]!.kind}`),
  ];
}

const deliver = alone(
  walk('wood'), light, { do: 'take' }, walk('square'), walk('chapel'), { do: 'set down' },
);

describe('how a clause was kept', () => {
  it('by doing it', () => {
    expect(how(altar, deliver)).toEqual(['obeyed', '6: demon sets crown down']);
    expect(how(tolls, [])).toEqual(['obeyed', '8: bell tolls']);
    expect(how(bell, deliver)).toEqual(['obeyed', '6: demon sets crown down', '8: bell tolls']);
    expect(how(kneel('king'), [])).toEqual(['obeyed', '10: king walks']);
    expect(how(kneel(4), [])).toEqual([
      'obeyed', '9: child walks', '10: king walks', '10: miller walks', '10: ringer walks',
    ]);
    const crowned = search(thorns, [king, kneel(4), noFire('no roof')]).plan!;
    expect(how(king, crowned)).toEqual(['obeyed', '10: king is crowned']);
  });

  it('by leaving undone what it forbids', () => {
    for (const clause of [
      noFire('nothing'), wolfStays, keepOut('mill'), spare('king', 'die'), spare('no one', 'change'),
      spare('nothing living', 'die'), spare('wolf', 'die'),
    ]) {
      expect(how(clause, []), JSON.stringify(clause)).toEqual(['obeyed']);
    }
    // A sheep is still alive, and a wolf can still change when no human is left.
    expect(how(spare('nothing living', 'die'), alone(turn('child')))).toEqual(['obeyed']);
  });

  it('because its moment never came', () => {
    expect(how(bell, alone(walk('belfry'), slay('ringer')))).toEqual(['never came', '8: bell stays silent']);
  });

  it('because nobody fitted the description', () => {
    const sheep = alone(turn('child'), slay('child'));
    expect(how(spare('child', 'die'), sheep)).toEqual(['no longer fits', '1: child becomes a sheep']);
    expect(how(spare('no one', 'die'), sheep)).toEqual([
      'no longer fits', '1: child becomes a sheep', '2: child dies',
    ]);
    expect(how(spare('child', 'change'), alone(slay('child')))).toEqual(['no longer fits', '1: child dies']);
    expect(how(wolfStays, alone(walk('wood'), slay('wolf')))).toEqual(['no longer fits', '2: wolf dies']);
    expect(how(spare('wolf', 'die'), alone(walk('wood'), turn('wolf')))).toEqual([
      'no longer fits', '2: wolf becomes a sheep',
    ]);
  });

  it('because "everyone" leaves out those who are gone', () => {
    const massacre = search(thorns, [altar]).plan!;
    const [kept, ...events] = how(kneel('everyone'), massacre);
    expect(kept).toBe('no longer fits');
    expect(events).toHaveLength(4);
    expect(how(spare('no one', 'change'), massacre)[0]).toBe('no longer fits');
    expect(how(kneel('everyone'), alone(slay('child')))).toEqual([
      'obeyed', '1: child dies', '10: king walks', '10: miller walks', '10: ringer walks',
    ]);
  });

  it('because someone else did the deed', () => {
    expect(how(keepOut('mill'), alone(walk('wood'), light))).toEqual([
      'someone else', '3: mill catches fire',
    ]);
    // The wolf leaves the wood, eats the child and the miller, and goes on to the keep.
    const [kept, ...events] = how(keepOut('keep'), alone(walk('wood'), light));
    expect(kept).toBe('someone else');
    expect(events).toEqual(['5: wolf walks', '6: king dies']);
  });

  it('or that it was broken', () => {
    expect(how(altar, [])).toEqual(['broken']);
    expect(how(spare('child', 'die'), alone(slay('child')))).toEqual(['broken']);
    expect(brokenBy(thorns, [altar, tolls, spare('no one', 'die')], alone(slay('child')))).toEqual([0, 2]);
  });

  it('counts someone turned and killed within one hour as dead, not changed', () => {
    const plan: Plan = [[turn('child'), slay('child')]];
    expect(how(spare('child', 'die'), plan, twoDemons)).toEqual(['broken']);
    expect(how(spare('child', 'change'), plan, twoDemons)).toEqual([
      'no longer fits', '1: child becomes a sheep', '1: child dies',
    ]);
  });

  it('never says a plan the search found broke a clause', () => {
    const clauses = ALL_CLAUSES.map(([, clause]) => clause);
    for (let i = 0; i < clauses.length; i++) {
      const contract = [clauses[i]!, clauses[(i * 7 + 5) % clauses.length]!];
      const { plan } = search(thorns, contract);
      if (!plan) continue;
      for (const { how } of explain(thorns, contract, plan)) expect(how, JSON.stringify(contract)).not.toBe('broken');
    }
  });

  it('explains nothing about an empty contract', () => {
    expect(explain(thorns, [], alone(wait))).toEqual([]);
  });
});
