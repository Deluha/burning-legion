import { describe, expect, it } from 'vitest';
import {
  compileLevel, compileVillage, contractWords, LevelError, listSentences, nextTiles, readText,
  readTiles, type LevelData, type Sentence,
} from '../engine/index.ts';
import { ALL_CLAUSES, allSentences, altar, DIRECT_WORDS, level, levelData, thorns, thornsData } from './support.ts';

const byText = (sentences: readonly Sentence[]) =>
  new Map(sentences.map(({ text, clause }) => [text, clause]));

describe('sentences', () => {
  it('are the 36 of the design document, with the same meaning', () => {
    expect(allSentences).toHaveLength(36);
    expect(byText(allSentences)).toEqual(new Map(ALL_CLAUSES));
  });

  it('are the 27 without the most direct words in the test level', () => {
    const direct = /\b(change|no one|nothing)\b/i;
    expect(level.sentences).toHaveLength(27);
    expect(byText(level.sentences)).toEqual(new Map(ALL_CLAUSES.filter(([text]) => !direct.test(text))));
    expect(DIRECT_WORDS.filter((word) => level.words.includes(word))).toEqual([]);
  });

  it('cost one for every word', () => {
    for (const { text, words } of allSentences) expect(words, text).toBe(text.split(' ').length);
    const cost = (...texts: string[]) => contractWords(texts.map((text) => readText(allSentences, text)!));
    // The contracts of the table in the design document.
    const crown = 'When the pact ends, the crown shall lie upon the altar.';
    const worn = 'When the pact ends, the king shall wear the crown.';
    const four = 'When the pact ends, four shall kneel in the chapel.';
    const everyone = 'When the pact ends, everyone shall kneel in the chapel.';
    const roofs = 'No roof shall burn.';
    expect(cost()).toBe(0);
    expect(cost(crown)).toBe(11);
    expect(cost(crown, roofs)).toBe(15);
    expect(cost(crown, roofs, everyone)).toBe(25);
    expect(cost(crown, roofs, four)).toBe(25);
    expect(cost(worn, four)).toBe(20);
    expect(cost(worn, four, roofs)).toBe(24);
  });

  it('can be built tile by tile', () => {
    for (const sentence of allSentences) {
      sentence.tiles.forEach((tile, i) => {
        const row = sentence.tiles.slice(0, i);
        expect(nextTiles(allSentences, row)).toContain(tile);
        expect(readTiles(allSentences, row)).toBeNull();
      });
      expect(readTiles(allSentences, sentence.tiles)).toBe(sentence);
      expect(nextTiles(allSentences, sentence.tiles)).toEqual([]);
    }
    expect(nextTiles(level.sentences, ['the wolf', 'shall not'])).toEqual(['leave', 'die']);
    expect(nextTiles(level.sentences, ['the wolf', 'burn'])).toEqual([]);
    expect(readTiles(level.sentences, ['the wolf', 'burn'])).toBeNull();
  });

  it('can be read whatever their capitals and stops', () => {
    expect(readText(level.sentences, ' when the PACT ends the crown  shall lie upon the altar')?.clause).toEqual(altar);
    expect(readText(level.sentences, 'Nothing shall burn.')).toBeNull();
    expect(readText(level.sentences, '')).toBeNull();
  });

  it('only speak of what the village has', () => {
    const { hours, places, square, chapel, people, demons, harm } = thornsData;
    const bare = compileVillage({ hours, places, square, chapel, people, demons, harm });
    const texts = listSentences(bare).map(({ text }) => text).join('\n');
    expect(texts).not.toMatch(/wolf|crown|bell|square/i);
    expect(texts).toContain('When the pact ends, one shall kneel in the chapel.');
    expect(texts).not.toMatch(/five/);
    expect(listSentences(thorns).filter(({ text }) => /square/.test(text))).toEqual([]);
  });
});

describe('a level', () => {
  const broken: [string, Partial<Record<keyof LevelData, unknown>>, RegExp][] = [
    ['has a bad id', { id: 'The Crown' }, /id must be/],
    ['has no title', { title: ' ' }, /needs a title/],
    ['has no page', { page: undefined }, /page must have room/],
    ['has a page that is too long', { page: 201 }, /page must have room/],
    ['has a page with half a word', { page: 24.5 }, /page must have room/],
    ['has no words', { words: undefined }, /list of words/],
    ['has a word twice', { words: [...levelData.words, 'burn'] }, /"burn" is there twice/],
    ['has an unknown word', { words: [...levelData.words, 'dragon'] }, /"dragon" fits into no clause/],
    ['has a word nothing goes with', { words: levelData.words.filter((w) => w !== 'toll') }, /"the bell" fits into no clause/],
  ];
  it.each(broken)('is refused if it %s', (_, change, message) => {
    const load = () => compileLevel({ ...levelData, ...change } as LevelData);
    expect(load).toThrow(LevelError);
    expect(load).toThrow(message);
  });
});
