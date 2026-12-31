import { describe, expect, it } from 'vitest';
import {
  contractWords, findClash, prove, RULES_VERSION, search, type Clause, type Sentence, type Village,
} from '../engine/index.ts';
import { cheapestCover, TooManySteps } from '../engine/cover.ts';
import {
  allSentences, altar, king, kneel, level, noFire, spare, thorns, thornsData, thornsWith, wolfStays,
} from './support.ts';

const texts = (contracts: readonly (readonly Sentence[])[]) =>
  contracts.map((contract) => contract.map(({ text }) => text));
const clausesOf = (contract: readonly Sentence[]) => contract.map(({ clause }) => clause);

const WORN = 'When the pact ends, the king shall wear the crown.';
const FOUR = 'When the pact ends, four shall kneel in the chapel.';
const ROOFS = 'No roof shall burn.';

/** Every subset of the numbers below `count`. */
const subsets = (count: number): number[][] =>
  Array.from({ length: 1 << count }, (_, bits) =>
    Array.from({ length: count }, (_, i) => i).filter((i) => (bits >> i) & 1),
  );
const holds = (all: readonly number[], some: readonly number[]) => some.every((i) => all.includes(i));

describe('the prover', () => {
  it("finds the only 24-word answer with the test level's words", () => {
    const proof = prove(level.village, level.sentences);
    expect(proof).toMatchObject({ rules: RULES_VERSION, complete: true });
    expect(texts(proof.contracts)).toEqual([[WORN, FOUR, ROOFS]]);
    expect(contractWords(proof.contracts[0]!)).toBe(24);
  });

  it('finds the three 22-word answers with all 36 clauses', () => {
    const { contracts, complete } = prove(thorns, allSentences);
    expect(complete).toBe(true);
    expect(contracts.map(contractWords)).toEqual([22, 22, 22]);
    expect(texts(contracts).map((c) => c.toSorted()).sort()).toEqual(
      [
        [WORN, ROOFS, 'No one shall die.', 'No one shall change.'],
        [WORN, ROOFS, 'No one shall die.', 'Nothing living shall change.'],
        [WORN, ROOFS, 'Nothing living shall die.', 'No one shall change.'],
      ].map((c) => c.toSorted()).sort(),
    );
  });

  it('finds every airtight contract that fits on the page', () => {
    const { contracts, complete } = prove(level.village, level.sentences, { within: level.page });
    expect(complete).toBe(true);
    expect(texts(contracts)).toEqual([[WORN, FOUR, ROOFS], [WORN, FOUR, 'The mill shall not burn.']]);
  });

  it('agrees with trying every contract', () => {
    const short = { hours: 5, bell: { ...thornsData.bell!, hour: 2 } };
    const demons = (powers: typeof thornsData.demons.powers) => ({ ...thornsData.demons, powers });
    const about = (pattern: RegExp) => allSentences.filter(({ text }) => pattern.test(text));
    const kept = { at: 'chapel', owner: 'king' };
    const cases: [Village, Sentence[]][] = [
      // Fire: many ways to forbid it, and the wood lets the wolf out.
      [thornsWith({ ...short, demons: demons(['light']), crown: kept }), about(/shall( not)? burn|enter the (keep|mill|wood)/)],
      // Death and sheep: "nothing", "no one" and names overlap, and nobody else covers everyone.
      [thornsWith({ ...short, demons: demons(['slay', 'turn']), crown: kept }), about(/^No.*(die|change)|four|(king|wolf) shall not die|wear/)],
      // A job to do, which clashes with some of the bans.
      [thornsWith({ ...short, demons: demons(['carry', 'light']), crown: { at: 'wood', owner: 'king' } }), about(/crown|burn|toll\./)],
      [thornsWith({ ...short, demons: demons([]), crown: kept }), about(/bell|wear|everyone/)],
    ];
    let answers = 0;
    for (const [village, sentences] of cases) {
      const all = subsets(sentences.length).map((set) => {
        const contract = set.map((i) => sentences[i]!);
        return { set, words: contractWords(contract), verdict: search(village, clausesOf(contract)).verdict };
      });
      const airtight = all.filter(({ verdict }) => verdict === 'airtight');
      const minimal = airtight.filter(
        ({ set }) => !airtight.some((other) => other.set.length < set.length && holds(set, other.set)),
      );
      const least = Math.min(...airtight.map(({ words }) => words));
      const asKeys = (sets: number[][]) => sets.map((set) => set.join()).sort();
      const found = (options: { within?: number }) => {
        const { contracts, complete } = prove(village, sentences, options);
        expect(complete).toBe(true);
        return asKeys(contracts.map((c) => c.map((s) => sentences.indexOf(s))));
      };
      expect(found({})).toEqual(asKeys(airtight.filter(({ words }) => words === least).map(({ set }) => set)));
      expect(found({ within: 30 })).toEqual(asKeys(minimal.filter(({ words }) => words <= 30).map(({ set }) => set)));
      answers += minimal.length;

      const impossible = all.filter(({ verdict }) => verdict === 'impossible');
      for (const { set, verdict } of all.filter((_, i) => i % 7 === 0 || i === all.length - 1)) {
        const clash = findClash(village, set.map((i) => sentences[i]!.clause));
        if (verdict !== 'impossible') {
          expect(clash).toBeNull();
          continue;
        }
        const chosen = (clash as number[]).map((i) => set[i]!);
        expect(impossible.some((other) => other.set.join() === chosen.join())).toBe(true);
        expect(chosen.length).toBe(
          Math.min(...impossible.filter((other) => holds(set, other.set)).map((other) => other.set.length)),
        );
      }
    }
    // Otherwise the comparison would show nothing.
    expect(answers).toBeGreaterThan(10);
  });

  it('says so if no contract is airtight', () => {
    const hopeless = level.sentences.filter(({ text }) => text !== WORN && !text.includes('crown'));
    expect(prove(thorns, hopeless)).toMatchObject({ contracts: [], complete: true });
    expect(prove(thorns, [])).toMatchObject({ contracts: [], complete: true, searches: 1 });
    expect(prove(level.village, level.sentences, { within: 23 })).toMatchObject({ contracts: [], complete: true });
  });

  it('gives up instead of going on for ever', () => {
    expect(prove(thorns, level.sentences, { searches: 5 })).toMatchObject({ contracts: [], complete: false, searches: 5 });
    expect(prove(thorns, level.sentences, { limit: 100 })).toMatchObject({ contracts: [], complete: false });
    expect(findClash(thorns, [altar, kneel(4)], { limit: 100 })).toBe('too big');
  });
});

describe('the smallest clash', () => {
  const clash = (...contract: Clause[]) => findClash(thorns, contract);

  it('names the two clauses that clash in the impossible contract', () => {
    expect(clash(altar, noFire('no roof'), kneel(4))).toEqual([0, 2]);
    expect(clash(kneel(4), noFire('no roof'), altar)).toEqual([0, 2]);
  });

  it('can need more than two clauses', () => {
    const contract = [king, wolfStays, spare('nothing living', 'change'), spare('wolf', 'die')];
    expect(clash(...contract)).toEqual([0, 1, 2, 3]);
  });

  it('counts a clause that is there twice once', () => {
    expect(clash(altar, altar, kneel(4))).toHaveLength(2);
  });

  it('is nothing if the contract can be kept', () => {
    expect(clash()).toBeNull();
    expect(clash(altar)).toBeNull();
  });
});

describe('the cheapest cover', () => {
  const cover = (costs: number[], include: number[][], avoid: number[][], most = 100) =>
    cheapestCover(costs, include, avoid, most, { left: 100_000 });

  it('agrees with trying every choice', () => {
    let seed = 7;
    const below = (n: number) => {
      seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
      return (seed >> 8) % n;
    };
    const all = subsets(7);
    for (let round = 0; round < 300; round++) {
      const costs = Array.from({ length: 7 }, () => 1 + below(5));
      const sets = (count: number) => Array.from({ length: count }, () => all[1 + below(127)]!);
      const include = sets(below(6));
      const avoid = sets(below(6));
      const most = 3 + below(20);
      const price = (set: readonly number[]) => set.reduce((sum, i) => sum + costs[i]!, 0);
      const fits = (set: readonly number[]) =>
        price(set) <= most &&
        include.every((other) => other.some((i) => set.includes(i))) &&
        !avoid.some((other) => holds(set, other));
      const least = Math.min(...all.filter(fits).map(price));
      const found = cover(costs, include, avoid, most);
      if (least === Infinity) expect(found).toBeNull();
      else {
        expect(fits(found!)).toBe(true);
        expect(price(found!)).toBe(least);
      }
    }
  });

  it('stops when it runs out of steps', () => {
    expect(() => cheapestCover([1, 1], [[0], [1]], [], 9, { left: 2 })).toThrow(TooManySteps);
  });
});
