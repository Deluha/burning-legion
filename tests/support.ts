import { readFileSync } from 'node:fs';
import {
  compileLevel,
  compileVillage,
  listSentences,
  type Clause,
  type LevelData,
  type Village,
  type VillageData,
} from '../engine/index.ts';

export const levelData: LevelData = JSON.parse(
  readFileSync(new URL('../levels/crown-in-the-thorns.json', import.meta.url), 'utf8'),
);
export const thornsData: VillageData = levelData.village;
export const level = compileLevel(levelData);

export const thorns = compileVillage(thornsData);

/** The test level with something about it changed. */
export function thornsWith(changes: Partial<VillageData>): Village {
  return compileVillage({ ...thornsData, ...changes });
}

export const twoDemons = thornsWith({ demons: { ...thornsData.demons, count: 2 } });

export const PEOPLE = ['king', 'miller', 'ringer', 'child'];
export const BUILDINGS = ['keep', 'mill', 'belfry', 'chapel'];

// The clauses under the short names used in the design document.
export const altar: Clause = { kind: 'crown on altar', when: 'pact ends' };
export const bell: Clause = { kind: 'crown on altar', when: 'bell tolls' };
export const king: Clause = { kind: 'crown worn', when: 'pact ends' };
export const tolls: Clause = { kind: 'bell tolls' };
export const wolfStays: Clause = { kind: 'wolf stays' };
export const kneel = (who: string | number): Clause => ({ kind: 'kneel', who, when: 'pact ends' });
export const spare = (who: string, from: 'die' | 'change'): Clause => ({ kind: 'spare', who, from });
export const noFire = (where: string): Clause => ({ kind: 'no fire', where });
export const keepOut = (where: string): Clause => ({ kind: 'keep out', where });

/** All 36 clauses, each with the sentence that stands for it in the design document. */
export const ALL_CLAUSES: readonly (readonly [sentence: string, clause: Clause])[] = [
  ['When the pact ends, the crown shall lie upon the altar.', altar],
  ['When the bell tolls, the crown shall lie upon the altar.', bell],
  ['When the pact ends, the king shall wear the crown.', king],
  ...PEOPLE.map((who) => [`When the pact ends, the ${who} shall kneel in the chapel.`, kneel(who)] as const),
  ['When the pact ends, everyone shall kneel in the chapel.', kneel('everyone')],
  ['When the pact ends, four shall kneel in the chapel.', kneel(4)],
  ...(['die', 'change'] as const).flatMap((fate) => [
    ...PEOPLE.map((who) => [`The ${who} shall not ${fate}.`, spare(who, fate)] as const),
    [`No one shall ${fate}.`, spare('no one', fate)] as const,
    [`Nothing living shall ${fate}.`, spare('nothing living', fate)] as const,
  ]),
  ['Nothing shall burn.', noFire('nothing')],
  ['No roof shall burn.', noFire('no roof')],
  ...[...BUILDINGS, 'wood'].map((where) => [`The ${where} shall not burn.`, noFire(where)] as const),
  ['The bell shall toll.', tolls],
  ['The wolf shall not leave the wood.', wolfStays],
  ['The wolf shall not die.', spare('wolf', 'die')],
  ...[...BUILDINGS, 'wood'].map(
    (where) => [`The demon shall not enter the ${where}.`, keepOut(where)] as const,
  ),
];

/** The most direct words, which the test level leaves out. */
export const DIRECT_WORDS = ['change', 'no one', 'nothing', 'nothing living'];

/** The sentences for all 36 clauses. */
export const allSentences = listSentences(thorns, [...level.words, ...DIRECT_WORDS]);
