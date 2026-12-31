/** The parts of the book that need no browser. */
import { describe, expect, it } from 'vitest';
import { compileVillage, search, type Clause, type Sentence, type VillageData } from '../engine/index.ts';
import { answer } from '../web/answer.ts';
import { heldDear, losses } from '../web/losses.ts';
import { villageLore } from '../web/lore.ts';
import { median, questionFor, report, TRIALS } from '../web/speed.ts';
import { addTile, EMPTY, judgeDraft, openPage, strikeOut, undo, writeDown, type Writing } from '../web/writing.ts';
import { altar, kneel, king, level, levelData, noFire, spare, thorns, thornsData } from './support.ts';

const ALTAR = ['when the pact ends', 'the crown', 'shall', 'lie upon the altar'];
const KING = ['when the pact ends', 'the king', 'shall', 'wear the crown'];
const FOUR = ['when the pact ends', 'four', 'shall', 'kneel in the chapel'];
const MILL = ['the mill', 'shall not', 'burn'];
const write = (now: Writing, ...clauses: string[][]): Writing =>
  clauses.flat().reduce((page, tile) => addTile(level, page, tile), now);
const texts = ({ contract }: { contract: readonly Sentence[] }) => contract.map(({ text }) => text);

describe('writing', () => {
  it('puts a finished clause on the page', () => {
    expect(write(EMPTY, KING.slice(0, 3))).toMatchObject({ contract: [], draft: KING.slice(0, 3) });
    const page = write(EMPTY, KING, MILL);
    expect(page.draft).toEqual([]);
    expect(texts(page)).toEqual(['When the pact ends, the king shall wear the crown.', 'The mill shall not burn.']);
  });

  it('starts with what somebody else has written, which can be struck out but not undone', () => {
    const page = openPage(level);
    expect(texts(page)).toEqual(['When the pact ends, the crown shall lie upon the altar.']);
    expect(undo(page)).toBe(page);
    expect(texts(strikeOut(page, 0))).toEqual([]);
    expect(texts(undo(strikeOut(page, 0)))).toEqual(texts(page));
  });

  it('ignores a tile that does not fit', () => {
    const page = write(EMPTY, ['the mill']);
    expect(addTile(level, page, 'burn')).toBe(page);
  });

  it('undoes every step, one at a time', () => {
    const steps = [EMPTY];
    for (const tile of [...KING, ...MILL]) steps.push(addTile(level, steps.at(-1)!, tile));
    steps.push(strikeOut(steps.at(-1)!, 0));
    expect(texts(steps.at(-1)!)).toEqual(['The mill shall not burn.']);
    let now = steps.at(-1)!;
    for (const earlier of steps.slice(0, -1).reverse()) expect((now = undo(now))).toEqual(earlier);
    expect(undo(now)).toBe(now);
  });

  it('keeps a clause off the page if it is there already or has no room', () => {
    expect(judgeDraft(level, write(EMPTY, KING, KING))).toBe('said already');
    // 10 + 10 + 11 words, on a page for 26.
    const full = write(EMPTY, KING, FOUR, ALTAR);
    expect(full).toMatchObject({ draft: ALTAR, contract: { length: 2 } });
    expect(judgeDraft(level, full)).toBe('no room');
    expect(writeDown(level, full)).toBe(full);
    const roomier = strikeOut(full, 0);
    expect(judgeDraft(level, roomier)).toBe('fits');
    expect(texts(writeDown(level, roomier))).toEqual([
      'When the pact ends, four shall kneel in the chapel.', 'When the pact ends, the crown shall lie upon the altar.',
    ]);
  });
});

describe('losses', () => {
  const contracts: Clause[][] = [
    [], [altar], [altar, noFire('no roof')], [altar, spare('no one', 'die')], [king, spare('nothing living', 'die')],
    [king, kneel(4)], [king, kneel(4), noFire('no roof')],
  ];
  it.each(contracts.map((each) => [each]))('add up to the harm the engine counts', (contract) => {
    const { harm, plan } = answer({ village: thornsData, clauses: contract }, () => {});
    const lost = losses(thorns, plan!.story.situations.at(-1)!);
    expect(lost.reduce((sum, each) => sum + each.harm, 0)).toBe(harm);
  });

  it('are listed only if the village can have them', () => {
    expect(heldDear(thorns).map(({ harm }) => harm)).toEqual([10, 6, 5, 20]);
    const rest: VillageData = { ...thornsData };
    delete (rest as { crown?: unknown }).crown;
    expect(heldDear(compileVillage(rest)).map(({ harm }) => harm)).toEqual([10, 6, 5]);
  });
});

describe('the answer', () => {
  it('counts futures while it searches, up to the number in the verdict', () => {
    const counts: number[] = [];
    const { considered } = answer({ village: thornsData, clauses: [altar] }, (n) => counts.push(n));
    expect(counts).toHaveLength(thorns.hours);
    expect(counts).toEqual([...counts].sort((a, b) => a - b));
    expect(counts.at(-1)).toBe(considered);
    expect(considered).toBe(search(thorns, [altar]).futures.considered);
  });

  it('says what clashes only if the contract is impossible', () => {
    const { plan, clash } = answer({ village: thornsData, clauses: [noFire('no roof'), altar, kneel(4)] }, () => {});
    expect(plan).toBeNull();
    expect(clash).toEqual([1, 2]);
    expect(answer({ village: thornsData, clauses: [altar] }, () => {}).clash).toBeNull();
  });
});

describe('measuring the search', () => {
  it('asks what it says it asks', () => {
    // The searches for two demons are slow, and the design document has their results.
    const verdicts = TRIALS.filter(({ demons }) => demons === 1)
      .map((trial) => answer(questionFor(trial, levelData, level), () => {}).verdict);
    expect(verdicts).toEqual(['leaky', 'leaky', 'impossible', 'airtight']);
    expect(TRIALS.map((trial) => questionFor(trial, levelData, level).village.demons.count)).toEqual([1, 1, 1, 1, 2, 2, 2]);
  });

  it('reports the middle and the worst of the times', () => {
    expect(median([5, 1, 9])).toBe(5);
    expect(median([1, 9, 5, 2])).toBe(3.5);
    const device = { name: ' Test phone ', browser: 'Test browser', cores: undefined };
    const results = [{ trial: TRIALS[0]!, verdict: 'leaky' as const, took: [100, 1234, 200] }];
    expect(report(device, results, false, null)).toBe([
      'Phone: Test phone', 'Browser: Test browser', 'Processor cores: unknown', 'Rules version: 1',
      'Empty page: usually 0.20 s, at worst 1.23 s (3 times, leaky)',
    ].join('\n'));
    expect(report(device, results, true, null)).toContain('out of sight');
    expect(report(device, [], false, 'The demon broke down.')).toContain('It stopped early. The demon broke down.');
  });
});

it('the village is described by its names', () => {
  const lore = villageLore(thorns);
  expect(lore).toContain('If the wood burns for more than an hour, the fire spreads to the mill.');
  for (const line of lore) expect(line).not.toMatch(/undefined|null|the \d/);
  expect(lore).toContain('Only a living human can kneel.');
});
