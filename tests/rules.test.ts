/** The rules that the expected results can't check, listed at the end of docs/DESIGN.md. */
import { describe, expect, it } from 'vitest';
import {
  compileVillage, PlanError, tell, type Action, type Clause, type Plan, type Village,
} from '../engine/index.ts';
import { compileContract, hourBreaks } from '../engine/clauses.ts';
import { carryOut } from '../engine/story.ts';
import { spare, thorns, thornsData, thornsWith, twoDemons } from './support.ts';

const wait: Action = { do: 'wait' };
const take: Action = { do: 'take' };
const setDown: Action = { do: 'set down' };
const light: Action = { do: 'light' };
const douse: Action = { do: 'douse' };
const walk = (to: string): Action => ({ do: 'walk', to });
const slay = (who: string): Action => ({ do: 'slay', who });
const turn = (who: string): Action => ({ do: 'turn', who });

/** A plan for one demon. */
const alone = (...actions: Action[]): Plan => actions.map((action) => [action]);
/** The village at the end of an hour. */
const after = (v: Village, plan: Plan, hour: number) => tell(v, plan).situations[hour]!;
const movedPeople = (changes: Record<string, string>) =>
  thornsData.people.map(({ id, at }) => ({ id, at: changes[id] ?? at }));

describe('rules the expected results cannot check', () => {
  it('spreads the fire before the wolf acts', () => {
    const v = thornsWith({ fireSpreads: [{ from: 'mill', to: 'wood' }] });
    const plan = alone(walk('mill'), light);
    expect(after(v, plan, 2).wolf).toEqual({ is: 'wolf', at: 'wood' });
    // The wood catches fire in hour 3, and the wolf is gone in the same hour.
    expect(after(v, plan, 3).places['wood']).toBe('burning');
    expect(after(v, plan, 3).wolf).toEqual({ is: 'wolf', at: 'square' });
  });

  it('lets only the burning wood make the wolf flee', () => {
    // The wolf leaves the wood in hour 2, kills the child and the miller, who fled to the square,
    // and reaches the keep in hour 5.
    const plan = alone(walk('wood'), light, walk('square'), walk('keep'), wait, light);
    expect(after(thorns, plan, 5).wolf).toEqual({ is: 'wolf', at: 'keep' });
    const { places, wolf, people } = after(thorns, plan, 6);
    expect(places['keep']).toBe('burning');
    expect(wolf).toEqual({ is: 'wolf', at: 'keep' });
    expect(people['king']).toEqual({ is: 'dead' });
  });

  it('makes people flee an old fire as well as a new one', () => {
    // On the way to the chapel there is a hall. The king walks in as the demon sets it alight.
    const v = compileVillage({
      demons: thornsData.demons,
      harm: thornsData.harm,
      square: 'square',
      chapel: 'chapel',
      hours: 4,
      places: [
        { id: 'square', links: ['hall'] },
        { id: 'keep', links: ['hall'] },
        { id: 'hall', links: ['square', 'keep', 'chapel'], burns: true },
        { id: 'chapel', links: ['hall'] },
      ],
      people: [{ id: 'king', at: 'keep' }, { id: 'ringer', at: 'chapel' }],
      bell: { at: 'chapel', ringer: 'ringer', hour: 1 },
    });
    const plan = alone(walk('hall'), light);
    expect(after(v, plan, 2).places['hall']).toBe('burning');
    expect(after(v, plan, 2).people['king']).toEqual({ is: 'human', at: 'hall' });
    // If the old fire had gone out first, he would have walked on to the chapel.
    expect(after(v, plan, 3).people['king']).toEqual({ is: 'human', at: 'square' });
    expect(after(v, plan, 3).places['hall']).toBe('burnt');
  });

  it("doesn't let someone who flees also walk in the same hour", () => {
    const plan = alone(walk('keep'), ...Array<Action>(7).fill(wait), light);
    expect(after(thorns, plan, 8).tolled).toBe(true);
    expect(after(thorns, plan, 9).people['king']).toEqual({ is: 'human', at: 'square' });
    expect(after(thorns, plan, 9).people['child']).toEqual({ is: 'human', at: 'chapel' });
    expect(after(thorns, plan, 10).people['king']).toEqual({ is: 'human', at: 'chapel' });
  });

  it('lets a fire go out by itself at the end of the hour after it started', () => {
    const { situations } = tell(thorns, alone(walk('wood'), light));
    expect(situations.map(({ places }) => places['wood']).slice(1, 5)).toEqual([
      'untouched', 'burning', 'burnt', 'burnt',
    ]);
    // A fire that spread lives as long as one that was lit.
    expect(situations.map(({ places }) => places['mill']).slice(1, 6)).toEqual([
      'untouched', 'untouched', 'burning', 'burnt', 'burnt',
    ]);
  });

  it("doesn't let a burning or burnt place be lit again", () => {
    const lit = [walk('keep'), light];
    expect(() => tell(thorns, alone(...lit, light))).toThrow(PlanError);
    expect(() => tell(thorns, alone(...lit, wait, light))).toThrow(PlanError);
    expect(() => tell(thorns, alone(...lit, douse, light))).toThrow(PlanError);
  });

  it('tolls the bell only if the ringer is in the belfry', () => {
    expect(after(thorns, [], 7).tolled).toBe(false);
    expect(after(thorns, [], 8).tolled).toBe(true);
    const absent = thornsWith({ people: movedPeople({ ringer: 'keep' }) });
    expect(after(absent, [], 10).tolled).toBe(false);
    expect(after(absent, [], 10).places['belfry']).toBe('untouched');
  });

  it('lets the crown be set down anywhere', () => {
    const fetched = [walk('wood'), light, take];
    const lying = (at: string) => ({ is: 'lying', at });
    expect(after(thorns, alone(...fetched, setDown), 4).crown).toEqual(lying('wood'));
    expect(after(thorns, alone(...fetched, walk('square'), setDown), 5).crown).toEqual(lying('square'));
    for (const place of ['keep', 'mill', 'belfry', 'chapel']) {
      const plan = alone(...fetched, walk('square'), walk(place), setDown, take);
      expect(after(thorns, plan, 6).crown).toEqual(lying(place));
      expect(after(thorns, plan, 7).crown).toEqual({ is: 'carried', demon: 0 });
    }
  });

  it("doesn't let the king put the crown on in a burnt chapel", () => {
    // Somebody human can only stand in a burnt chapel if it was lit and put out within one hour.
    const v = thornsWith({
      people: movedPeople({ king: 'chapel' }),
      crown: { at: 'square', owner: 'king' },
      demons: { ...thornsData.demons, count: 2 },
    });
    const carry: Plan = [[take, walk('chapel')], [walk('chapel'), wait]];
    const crowned = after(v, [...carry, [setDown, wait]], 3);
    expect(crowned.crown).toEqual({ is: 'worn' });
    const burnt = after(v, [...carry, [light, douse], [setDown, wait]], 4);
    expect(burnt.places['chapel']).toBe('burnt');
    expect(burnt.people['king']).toEqual({ is: 'human', at: 'chapel' });
    expect(burnt.crown).toEqual({ is: 'lying', at: 'chapel' });
  });

  it("doesn't let the crown be taken off the king", () => {
    const v = thornsWith({ people: movedPeople({ king: 'chapel' }), crown: { at: 'square', owner: 'king' } });
    const crowned = [take, walk('chapel'), setDown];
    expect(after(v, alone(...crowned), 3).crown).toEqual({ is: 'worn' });
    expect(() => tell(v, alone(...crowned, take))).toThrow(PlanError);
    expect(() => tell(v, alone(...crowned, slay('king'), take))).toThrow(PlanError);
    expect(() => tell(v, alone(...crowned, turn('king'), take))).toThrow(PlanError);
    expect(after(v, alone(...crowned, slay('king')), 4).crown).toEqual({ is: 'worn' });
  });

  it("doesn't count somebody turned and killed within one hour as changed", () => {
    // The wolf stands in the square from hour 2, so it kills whomever the demon turns there.
    const v = thornsWith({ people: movedPeople({ king: 'square', miller: 'square', child: 'keep' }) });
    const plan = alone(walk('wood'), light, walk('square'), turn('miller'));
    const { cells } = carryOut(v, plan);
    expect(after(v, plan, 3).people['king']).toEqual({ is: 'dead' });
    expect(after(v, plan, 4).people['miller']).toEqual({ is: 'dead' });
    const breaks = (clause: Clause) =>
      hourBreaks(v, compileContract(v, [clause]), cells[3]!, cells[4]!);
    expect(breaks(spare('miller', 'change'))).toBe(false);
    expect(breaks(spare('no one', 'change'))).toBe(false);
    expect(breaks(spare('nothing living', 'change'))).toBe(false);
    expect(breaks(spare('miller', 'die'))).toBe(true);
    expect(breaks(spare('no one', 'die'))).toBe(true);
  });
});

describe('rules for two demons that the expected results cannot check', () => {
  const together: Plan = [[walk('wood'), walk('wood')]];

  it('lets the same demon act first every hour', () => {
    expect(after(twoDemons, [...together, [light, douse]], 2).places['wood']).toBe('burnt');
    expect(() => tell(twoDemons, [...together, [douse, light]])).toThrow(PlanError);
    expect(() => tell(twoDemons, [...together, [wait, wait], [douse, light]])).toThrow(PlanError);
  });

  it("doesn't let one demon take the crown from the other", () => {
    const plan: Plan = [...together, [light, take]];
    expect(after(twoDemons, plan, 2).crown).toEqual({ is: 'carried', demon: 1 });
    expect(() => tell(twoDemons, [...plan, [take, wait]])).toThrow(PlanError);
    expect(() => tell(twoDemons, [...plan, [setDown, wait]])).toThrow(PlanError);
  });

  it("doesn't let people react to a fire that was lit and put out within the same hour", () => {
    const keep: Plan = [[walk('keep'), walk('keep')]];
    const { places, people } = after(twoDemons, [...keep, [light, douse]], 2);
    expect(places['keep']).toBe('burnt');
    expect(people['king']).toEqual({ is: 'human', at: 'keep' });
    // The same goes for sheep and for the wolf.
    const flock = after(twoDemons, [...keep, [turn('king'), wait], [light, douse]], 3);
    expect(flock.people['king']).toEqual({ is: 'sheep', at: 'keep' });
    const wood = after(twoDemons, [...together, [light, douse]], 3);
    expect(wood.wolf).toEqual({ is: 'wolf', at: 'wood' });
    expect(wood.places['mill']).toBe('untouched');
  });
});
