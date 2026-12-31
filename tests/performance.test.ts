/** The performance: the beats of a plan, and what the demon writes in the margin. */
import { describe, expect, it } from 'vitest';
import { brokenBy, explain, search, tell, type Clause, type Plan, type Village } from '../engine/index.ts';
import { RULES_OF_READING } from '../web/lore.ts';
import { marginNote } from '../web/margin.ts';
import { endOfHour, listMoments } from '../web/performance.ts';
import { ALL_CLAUSES, altar, bell, keepOut, king, kneel, noFire, spare, thorns, tolls, twoDemons, wolfStays } from './support.ts';

const plans: [string, Village, Plan][] = [
  ['an ordinary day', thorns, []],
  ...([[], [altar], [altar, noFire('no roof')], [altar, spare('no one', 'die')], [king, spare('nothing living', 'die')],
    [king, wolfStays, spare('wolf', 'die')], [bell, tolls], [king, kneel(4)], [king, kneel(4), noFire('no roof')],
  ] as Clause[][]).map((contract, i): [string, Village, Plan] => [`plan ${i}`, thorns, search(thorns, contract).plan!]),
  ['two demons', twoDemons, [
    [{ do: 'walk', to: 'wood' }, { do: 'walk', to: 'wood' }], [{ do: 'light' }, { do: 'take' }],
    [{ do: 'walk', to: 'square' }, { do: 'douse' }], [{ do: 'wait' }, { do: 'set down' }],
  ]],
];

describe('the moments of a story', () => {
  it.each(plans)('end every hour as the engine does, and show every event once: %s', (_, v, plan) => {
    const story = tell(v, plan);
    const moments = listMoments(story);
    expect(moments.flatMap(({ events }) => events)).toEqual(story.events.map((_, n) => n));
    story.situations.forEach((situation, hour) => {
      const last = moments[endOfHour(moments, hour)]!;
      expect(last).toMatchObject({ hour, last: true });
      expect(last.now).toEqual(situation);
      expect(moments.filter((moment) => moment.hour === hour && moment.last)).toHaveLength(1);
    });
    const { graves } = moments.at(-1)!;
    const dead = Object.entries(story.situations.at(-1)!.people).filter(([, { is }]) => is === 'dead');
    expect(Object.keys(graves).sort()).toEqual(dead.map(([who]) => who).sort());
  });

  it('let the demon act before the village answers', () => {
    const story = tell(thorns, [[{ do: 'walk', to: 'wood' }], [{ do: 'light' }]]);
    const second = listMoments(story).filter(({ hour }) => hour === 2);
    expect(second.map(({ events }) => events.map((n) => story.events[n]!.subject))).toEqual([['wood'], ['wolf']]);
    expect(second[0]!.now.wolf).toEqual({ is: 'wolf', at: 'wood' });
  });
});

describe('margin notes', () => {
  const noteOf = (clause: Clause, plan: Plan, v = thorns) => {
    const [kept] = explain(v, [clause], plan);
    return marginNote(v, clause, kept!, tell(v, plan));
  };
  const walk = (to: string) => [{ do: 'walk', to } as const];
  const slay = (who: string) => [{ do: 'slay', who } as const];
  const turn = (who: string) => [{ do: 'turn', who } as const];

  it.each([
    [bell, [walk('belfry'), slay('ringer')], 'The bell never tolled, so I owed you nothing.', 1],
    [spare('miller', 'die'), [walk('mill'), turn('miller')], 'The miller became a sheep. There is no miller left to die.', 2],
    [spare('miller', 'die'), [walk('mill'), turn('miller'), slay('miller')], 'The miller became a sheep first. What died was not the miller.', 2],
    [spare('miller', 'change'), [walk('mill'), slay('miller')], 'The miller died, and the dead can’t be changed.', null],
    [kneel('everyone'), [turn('child')], 'Every living human knelt: the king, the miller and the ringer. The child was a living human no longer.', 3],
    [kneel('everyone'), [], 'Everyone knelt, as you asked.', null],
    [kneel('king'), [], 'The king knelt, as you asked.', null],
    [wolfStays, [walk('wood'), slay('wolf')], 'The wolf died in the wood. It never left.', null],
    [wolfStays, [walk('wood'), turn('wolf')], 'There is no wolf any more, only a sheep.', 2],
    [keepOut('mill'), [walk('wood'), [{ do: 'light' } as const]], 'I never set foot in the mill. The fire did.', 4],
    [noFire('mill'), [], 'The mill never burned.', null],
    [tolls, [], 'The bell tolled in hour 8, as you asked.', null],
  ] as [Clause, Plan, string, number | null][])('say how this was kept: %j', (clause, plan, text, rule) => {
    expect(noteOf(clause, plan)).toMatchObject({ text, rule });
  });

  it('say when the crown was taken back after the bell', () => {
    const { plan } = search(thorns, [bell, tolls]);
    expect(noteOf(bell, plan!)).toEqual({
      text: 'The crown lay on your altar when the bell tolled. You asked for no other moment.', rule: 1, hour: 9,
    });
    // Nobody took it back here, and the note is about the toll and not about the hour it was brought.
    const brought: Plan = [walk('wood'), [{ do: 'light' }], [{ do: 'take' }], walk('square'), walk('chapel'), [{ do: 'set down' }]];
    expect(noteOf(bell, brought)).toMatchObject({ rule: null, hour: 8 });
  });

  it('lead to the hour in which the last of them knelt', () => {
    expect(noteOf(kneel(4), [])).toMatchObject({ hour: 10 });
    // Or in which the last human was lost.
    const plan: Plan = [slay('child'), walk('keep'), slay('king'), walk('square'), walk('mill'), turn('miller'), walk('square'), walk('belfry'), turn('ringer')];
    expect(noteOf(kneel('everyone'), plan)).toMatchObject({ rule: 3, hour: 9 });
  });

  it('do not hide that somebody was turned and killed within the hour', () => {
    const plan: Plan = [[{ do: 'walk', to: 'mill' }, { do: 'walk', to: 'mill' }], [{ do: 'turn', who: 'miller' }, { do: 'slay', who: 'miller' }]];
    for (const who of ['miller', 'no one', 'nothing living']) {
      expect(noteOf(spare(who, 'change'), plan, twoDemons).text).toBe('The miller died within the hour of being turned.');
    }
  });

  it('are whole sentences for every clause that any of these plans keeps', () => {
    let seen = 0;
    for (const [, v, plan] of plans) {
      const story = tell(v, plan);
      const clauses = ALL_CLAUSES.map(([, clause]) => clause);
      const broken = brokenBy(v, clauses, plan);
      explain(v, clauses, plan).forEach((kept, i) => {
        if (broken.includes(i)) return;
        const { text, rule } = marginNote(v, clauses[i]!, kept, story);
        expect(text).toMatch(/^[A-Z].*\.$/);
        expect(text).not.toMatch(/undefined|null|: \.|the the| {2}|^ /);
        if (v.demons > 1) expect(text).not.toMatch(/\bI\b/);
        if (rule !== null) expect(RULES_OF_READING[rule - 1]).toBeDefined();
        seen++;
      });
    }
    expect(seen).toBeGreaterThan(150);
  });
});
