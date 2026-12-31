/** Every row under "Expected results" in docs/DESIGN.md. */
import { describe, expect, it } from 'vitest';
import { search, type Clause, type Village } from '../engine/index.ts';
import {
  altar, ALL_CLAUSES, bell, BUILDINGS, keepOut, king, kneel, noFire, PEOPLE, spare, thorns, tolls,
  twoDemons, wolfStays,
} from './support.ts';

type Row = readonly [contract: string, clauses: readonly Clause[], result: number | 'impossible' | 'airtight'];

const noDeath = spare('no one', 'die');
const noChange = spare('no one', 'change');
const noDeathAtAll = spare('nothing living', 'die');
const noChangeAtAll = spare('nothing living', 'change');
const noRoof = noFire('no roof');

const playersPath: Row[] = [
  ['No clauses', [], 75],
  ['Altar', [altar], 55],
  ['Altar + No roof shall burn', [altar, noRoof], 40],
  ['Altar + No roof shall burn + everyone shall kneel', [altar, noRoof, kneel('everyone')], 40],
  ['Altar + four shall kneel', [altar, kneel(4)], 'impossible'],
  ['Altar + No one shall die', [altar, noDeath], 22],
  ['Altar + No one shall die + No one shall change', [altar, noDeath, noChange], 10],
  ['Altar + No one shall die + No one shall change + No roof shall burn', [altar, noDeath, noChange, noRoof], 'impossible'],
  ['Altar + No one shall die + No one shall change + Nothing shall burn', [altar, noDeath, noChange, noFire('nothing')], 'impossible'],
  ['King', [king], 35],
  ['King + No one shall die', [king, noDeath], 21],
  ['King + No roof shall burn', [king, noRoof], 10],
  ['King + everyone shall kneel', [king, kneel('everyone')], 35],
  ['King + four shall kneel', [king, kneel(4)], 10],
  ['King + four shall kneel + No roof shall burn', [king, kneel(4), noRoof], 'airtight'],
  ['King + four shall kneel + The mill shall not burn', [king, kneel(4), noFire('mill')], 'airtight'],
];

const otherRules: Row[] = [
  ['Altar + all 8 of The [person] shall not [die, change]', [altar, ...PEOPLE.flatMap((who) => [spare(who, 'die'), spare(who, 'change')])], 10],
  ['Altar + all 4 of The [building] shall not burn', [altar, ...BUILDINGS.map(noFire)], 40],
  ['King + all 4 of the [person] shall kneel', [king, ...PEOPLE.map(kneel)], 10],
  ['All 4 of The demon shall not enter the [building]', BUILDINGS.map(keepOut), 65],
  ['The wood shall not burn + The demon shall not enter the mill', [noFire('wood'), keepOut('mill')], 60],
  ['Altar + the king shall kneel', [altar, kneel('king')], 'impossible'],
  ['King + Nothing shall burn', [king, noFire('nothing')], 'impossible'],
  ['King + The demon shall not enter the wood', [king, keepOut('wood')], 'impossible'],
  ['King + Nothing living shall die', [king, noDeathAtAll], 17],
  ['King + Nothing living shall die + Nothing living shall change', [king, noDeathAtAll, noChangeAtAll], 'impossible'],
  ['King + The wolf shall not leave the wood + The wolf shall not die', [king, wolfStays, spare('wolf', 'die')], 25],
  ['King + The wolf shall not leave the wood + Nothing living shall change', [king, wolfStays, noChangeAtAll], 25],
  ['The same + The wolf shall not die', [king, wolfStays, noChangeAtAll, spare('wolf', 'die')], 'impossible'],
  ['Altar + No roof shall burn + The king shall not die', [altar, noRoof, spare('king', 'die')], 30],
  ['Altar + No one shall die + everyone shall kneel', [altar, noDeath, kneel('everyone')], 17],
  ['Altar + The miller shall not die + The miller shall not change', [altar, spare('miller', 'die'), spare('miller', 'change')], 35],
  ['Altar + The ringer shall not die + The ringer shall not change', [altar, spare('ringer', 'die'), spare('ringer', 'change')], 45],
  ['the miller shall kneel', [kneel('miller')], 65],
  ['King + four shall kneel + The demon shall not enter the keep', [king, kneel(4), keepOut('keep')], 10],
  ['Bell + The bell shall toll', [bell, tolls], 70],
  ['Bell + No roof shall burn + The demon shall not enter the [belfry, chapel]', [bell, noRoof, keepOut('belfry'), keepOut('chapel')], 60],
];

const cheapestAirtight: Row[] = [
  ['King + No roof shall burn + No one shall die + No one shall change', [king, noRoof, noDeath, noChange], 'airtight'],
  ['King + No roof shall burn + No one shall die + Nothing living shall change', [king, noRoof, noDeath, noChangeAtAll], 'airtight'],
  ['King + No roof shall burn + Nothing living shall die + No one shall change', [king, noRoof, noDeathAtAll, noChange], 'airtight'],
];

// Step 5.1 makes these fast. Until then they only have to be right.
const withTwoDemons: Row[] = [
  ['King + four shall kneel + No roof shall burn', [king, kneel(4), noRoof], 'airtight'],
  ['King + Nothing living shall die + Nothing living shall change', [king, noDeathAtAll, noChangeAtAll], 20],
  ['King + four shall kneel + No roof shall burn + The demon shall not enter the wood', [king, kneel(4), noRoof, keepOut('wood')], 'impossible'],
  ['The wood shall not burn + all 4 of The demon shall not enter the [building]', [noFire('wood'), ...BUILDINGS.map(keepOut)], 50],
  ['King + The [miller, ringer, child] shall not die + Nothing living shall change', [king, ...['miller', 'ringer', 'child'].map((who) => spare(who, 'die')), noChangeAtAll], 25],
  ['Altar + the child shall kneel + No one shall die + No one shall change', [altar, kneel('child'), noDeath, noChange], 'impossible'],
  ['Nothing living shall die + The demon shall not enter the [keep, chapel]', [noDeathAtAll, keepOut('keep'), keepOut('chapel')], 49],
];

function result(village: Village, clauses: readonly Clause[], limit?: number): number | string | null {
  const { verdict, harm } = search(village, clauses, limit === undefined ? {} : { limit });
  return verdict === 'leaky' ? harm : verdict;
}

describe('expected results for one demon', () => {
  it.each([...playersPath, ...otherRules, ...cheapestAirtight])('%s', (_, clauses, expected) => {
    expect(result(thorns, clauses)).toBe(expected);
  });

  it('covers all 36 clauses of the design document', () => {
    expect(new Set(ALL_CLAUSES.map(([sentence]) => sentence)).size).toBe(36);
  });
});

describe('expected results for two demons', () => {
  it.each(withTwoDemons)('%s', { timeout: 300_000 }, (_, clauses, expected) => {
    expect(result(twoDemons, clauses, 10_000_000)).toBe(expected);
  });

  // The slowest of all takes about half a minute, so it only runs in the automatic checks.
  it.runIf(process.env['CI'])('King + four shall kneel + The mill shall not burn', { timeout: 600_000 }, () => {
    expect(result(twoDemons, [king, kneel(4), noFire('mill')], 10_000_000)).toBe(10);
  });
});
