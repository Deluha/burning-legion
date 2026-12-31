/** The rules that the expected results can't check, listed at the end of docs/DESIGN.md. */
import { describe, expect, it } from 'vitest';
import {
  compileVillage, PlanError, tell, type Action, type Clause, type Plan, type Village,
} from '../engine/index.ts';
import { describeAction, listActions, mostActions } from '../engine/actions.ts';
import { compileContract, endBreaks, hourBreaks } from '../engine/clauses.ts';
import { carryOut } from '../engine/story.ts';
import { altar, king, kneel, spare, thorns, thornsData, thornsWith, twoDemons } from './support.ts';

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

describe('rules for villages of other shapes', () => {
  it('lets the wolf follow somebody along a path of several steps', () => {
    const v = compileVillage({
      demons: { count: 1, at: 'wood', powers: ['light'] },
      harm: thornsData.harm,
      square: 'square',
      chapel: 'chapel',
      hours: 6,
      places: [
        { id: 'wood', links: ['square'], burns: true },
        { id: 'square', links: ['wood', 'lane', 'chapel'] },
        { id: 'lane', links: ['square', 'keep'] },
        { id: 'keep', links: ['lane'] },
        { id: 'chapel', links: ['square'] },
      ],
      people: [{ id: 'king', at: 'keep' }],
      wolf: { den: 'wood' },
    });
    const { situations } = tell(v, alone(light));
    expect(situations.map(({ wolf }) => wolf)).toEqual(
      ['wood', 'square', 'lane', 'keep', 'keep', 'lane', 'square'].map((at) => ({ is: 'wolf', at })),
    );
    expect(situations[4]!.people['king']).toEqual({ is: 'dead' });
  });
});

describe('a wolf at home', () => {
  it('hurts nobody, even those who are there with it', () => {
    const v = thornsWith({ people: movedPeople({ child: 'wood' }) });
    expect(after(v, [], 7).people['child']).toEqual({ is: 'human', at: 'wood' });
  });
});

describe('what a demon can do', () => {
  /** One hour in which the demon stands in the wood with the crown, the wolf and three people. */
  const crowd = thornsWith({
    people: movedPeople({ king: 'wood', miller: 'wood', ringer: 'wood' }),
    demons: { ...thornsData.demons, at: 'wood' },
  });
  const options = (v: Village, s: Int32Array) => {
    const codes = new Int32Array(mostActions(v));
    const count = listActions(v, s, 0, codes);
    return Array.from(codes.subarray(0, count), (code) => Object.values(describeAction(v, code)).join(' '));
  };

  it('is listed in the order that settles ties', () => {
    expect(options(crowd, crowd.start)).toEqual([
      'light', 'slay king', 'slay miller', 'slay ringer', 'slay wolf',
      'turn king', 'turn miller', 'turn ringer', 'turn wolf', 'walk square', 'wait',
    ]);
    // Two of them flee and the wolf goes. The sheep would burn, so turn nobody.
    const burning = carryOut(crowd, alone(light)).cells[1]!;
    expect(options(crowd, burning)).toEqual(['take', 'douse', 'walk square', 'wait']);
    const holding = carryOut(crowd, alone(light, take)).cells[2]!;
    expect(options(crowd, holding)).toEqual(['set down', 'walk square', 'wait']);
    expect(options(thorns, thorns.start)).toEqual([
      'slay child', 'turn child',
      'walk keep', 'walk mill', 'walk belfry', 'walk wood', 'walk chapel', 'wait',
    ]);
    const crownInKeep = thornsWith({
      crown: { at: 'keep', owner: 'king' },
      demons: { ...thornsData.demons, at: 'keep' },
    });
    expect(options(crownInKeep, crownInKeep.start).slice(0, 2)).toEqual(['take', 'light']);
  });

  it("doesn't depend on the order in which a level lists its links", () => {
    const shuffled = thornsWith({
      places: thornsData.places.map((p) => ({ ...p, links: p.links.toReversed() })),
    });
    expect(options(shuffled, shuffled.start)).toEqual(options(thorns, thorns.start));
  });

  it('can be told apart in the largest village', () => {
    const people = Array.from({ length: 30 }, (_, i) => ({ id: `villager ${i}`, at: 'wood' }));
    const v = thornsWith({
      people,
      crown: { at: 'keep', owner: 'villager 0' },
      bell: { at: 'belfry', ringer: 'villager 1', hour: 8 },
      demons: { ...thornsData.demons, at: 'wood' },
    });
    const listed = options(v, v.start);
    expect(new Set(listed).size).toBe(1 + 31 + 31 + 1 + 1);
    expect(tell(v, alone(slay('villager 29'))).situations[1]!.people['villager 29']).toEqual({ is: 'dead' });
    expect(tell(v, alone(slay('wolf'))).situations[1]!.wolf).toEqual({ is: 'dead' });
  });

  it('leaves out powers it does not have', () => {
    const without = (...missing: string[]) => thornsWith({
      people: movedPeople({ king: 'wood' }),
      demons: { count: 1, at: 'wood', powers: thornsData.demons.powers.filter((p) => !missing.includes(p)) },
    });
    const burning = (...missing: string[]) =>
      options(without(...missing), carryOut(without('none'), alone(light)).cells[1]!);
    expect(options(without('light'), without().start)).not.toContain('light');
    expect(options(without('slay'), without().start).filter((o) => o.startsWith('slay'))).toEqual([]);
    expect(options(without('turn'), without().start).filter((o) => o.startsWith('turn'))).toEqual([]);
    expect(burning('douse')).toEqual(['take', 'walk square', 'wait']);
    expect(burning('carry')).toEqual(['douse', 'walk square', 'wait']);
  });

  it('includes nothing against a wolf that has become a sheep', () => {
    const { cells } = carryOut(crowd, alone(turn('wolf')));
    expect(options(crowd, cells[1]!).filter((o) => o.includes('wolf'))).toEqual([]);
    expect(options(crowd, carryOut(crowd, alone(turn('king'))).cells[1]!)).toContain('slay king');
    expect(tell(crowd, alone(turn('wolf'))).situations[1]!.wolf).toEqual({ is: 'sheep' });
  });

  it('refuses plans that are too long or for too many demons', () => {
    expect(() => tell(thorns, alone(...Array<Action>(11).fill(wait)))).toThrow(PlanError);
    expect(() => tell(thorns, [[wait, wait]])).toThrow(PlanError);
    expect(() => tell(thorns, alone(slay('queen')))).toThrow(PlanError);
    expect(() => tell(thorns, alone(walk('moon')))).toThrow(PlanError);
  });
});

describe('when clauses are kept', () => {
  /** Whether this plan keeps this clause, however little harm it does. */
  const keeps = (v: Village, plan: Plan, clause: Clause): boolean => {
    const terms = compileContract(v, [clause]);
    const { cells } = carryOut(v, plan);
    return cells.slice(1).every((s, i) => !hourBreaks(v, terms, cells[i]!, s)) &&
      !endBreaks(v, terms, cells.at(-1)!);
  };
  const atToll = (clause: Clause): Clause => ({ ...clause, when: 'bell tolls' }) as Clause;
  // Everyone but the king stands in the chapel, which is also where the bell hangs.
  const flock = thornsWith({
    people: movedPeople({ miller: 'chapel', ringer: 'chapel', child: 'chapel' }),
    bell: { at: 'chapel', ringer: 'ringer', hour: 1 },
    crown: { at: 'chapel', owner: 'king' },
    hours: 3,
  });

  it('counts who kneels, at the right moment', () => {
    expect(keeps(flock, [], atToll(kneel(3)))).toBe(true);
    expect(keeps(flock, [], atToll(kneel(4)))).toBe(false);
    expect(keeps(flock, [], atToll(kneel(2)))).toBe(true);
    expect(keeps(flock, [], atToll(kneel('everyone')))).toBe(false);
    expect(keeps(flock, [], atToll(kneel('king')))).toBe(false);
    expect(keeps(flock, [], atToll(kneel('miller')))).toBe(true);
    // The king arrives in hour 3, and puts on the crown that lay on the altar.
    expect(keeps(flock, [], kneel('everyone'))).toBe(true);
    expect(keeps(flock, [], atToll(altar))).toBe(true);
    expect(keeps(flock, [], altar)).toBe(false);
    expect(keeps(flock, [], atToll(king))).toBe(false);
    expect(keeps(flock, [], king)).toBe(true);
  });

  it('holds every clause about the moment, not just one', () => {
    const terms = compileContract(flock, [atToll(altar), atToll(kneel(4))]);
    const { cells } = carryOut(flock, []);
    expect(hourBreaks(flock, terms, cells[0]!, cells[1]!)).toBe(true);
  });

  it('judges the toll by the end of its hour', () => {
    const v = thornsWith({
      crown: { at: 'square', owner: 'king' },
      bell: { ...thornsData.bell!, hour: 3 },
    });
    expect(keeps(v, alone(take, walk('chapel'), setDown), atToll(altar))).toBe(true);
    expect(keeps(v, alone(take, walk('chapel'), wait, setDown), atToll(altar))).toBe(false);
    // If the bell never tolls, the clause promises nothing.
    expect(keeps(v, alone(walk('belfry'), slay('ringer')), atToll(altar))).toBe(true);
  });

  it('judges the ban on burning and entering by what changes', () => {
    const plan = alone(walk('keep'), light);
    expect(keeps(thorns, plan, { kind: 'no fire', where: 'keep' })).toBe(false);
    expect(keeps(thorns, plan, { kind: 'no fire', where: 'mill' })).toBe(true);
    expect(keeps(thorns, plan, { kind: 'keep out', where: 'keep' })).toBe(false);
    // The demon starts in the square and never comes back to it.
    expect(keeps(thorns, plan, { kind: 'keep out', where: 'square' })).toBe(true);
    expect(keeps(thorns, [], { kind: 'keep out', where: 'square' })).toBe(true);
    expect(keeps(thorns, alone(walk('keep'), walk('square')), { kind: 'keep out', where: 'square' })).toBe(false);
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
