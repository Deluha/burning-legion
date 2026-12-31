import { compileVillage, type Village, type VillageData } from './village.ts';
import { listSentences, type Sentence } from './wording.ts';

/** A level file. */
export interface LevelData {
  /** Never changes and is never reused, because links and saves refer to it. */
  readonly id: string;
  readonly title: string;
  readonly village: VillageData;
  /** The word tiles the player gets. */
  readonly words: readonly string[];
  /** The most words the page has room for. */
  readonly page: number;
}

export interface Level {
  readonly id: string;
  readonly title: string;
  readonly village: Village;
  readonly words: readonly string[];
  readonly page: number;
  /** Everything the words can say. */
  readonly sentences: readonly Sentence[];
}

export class LevelError extends Error {
  override readonly name = 'LevelError';
}

const MAX_PAGE = 200;

/** Prepares a level for play, and refuses one that doesn't make sense. */
export function compileLevel(data: LevelData): Level {
  const { id, title, words, page } = data;
  const check = (condition: boolean, message: string): void => {
    if (!condition) throw new LevelError(message);
  };
  check(typeof id === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id), 'the id must be lower-case words joined by hyphens');
  check(typeof title === 'string' && title.trim() !== '', 'the level needs a title');
  check(
    Number.isInteger(page) && page >= 1 && page <= MAX_PAGE,
    `the page must have room for 1 to ${MAX_PAGE} words, not ${page}`,
  );
  check(Array.isArray(words), 'the level needs a list of words');

  const village = compileVillage(data.village);
  const sentences = listSentences(village, words);
  words.forEach((word, i) => {
    check(words.indexOf(word) === i, `the word tile "${word}" is there twice`);
    check(
      sentences.some(({ tiles }) => tiles.includes(word)),
      `the word tile "${word}" fits into no clause that these words can make`,
    );
  });
  return { id, title, village, words, page, sentences };
}
