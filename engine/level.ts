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
  /** The words of the cheapest airtight contract. The level checker proves this number. */
  readonly cheapest: number;
  /** Where the picture shows each place. */
  readonly map: Readonly<Record<string, Spot>>;
}

/** A column and a row of the picture, counted from 0. Three columns fit on a phone. */
export type Spot = readonly [column: number, row: number];

export interface Level {
  readonly id: string;
  readonly title: string;
  readonly village: Village;
  readonly words: readonly string[];
  readonly page: number;
  readonly cheapest: number;
  readonly map: Readonly<Record<string, Spot>>;
  /** Everything the words can say. */
  readonly sentences: readonly Sentence[];
}

export class LevelError extends Error {
  override readonly name = 'LevelError';
}

const MAX_PAGE = 200;
const COLUMNS = 3;
const MAX_ROWS = 10;

/** Prepares a level for play, and refuses one that doesn't make sense. */
export function compileLevel(data: LevelData): Level {
  const { id, title, words, page, cheapest, map } = data;
  const check = (condition: boolean, message: string): void => {
    if (!condition) throw new LevelError(message);
  };
  check(typeof id === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id), 'the id must be lower-case words joined by hyphens');
  check(typeof title === 'string' && title.trim() !== '', 'the level needs a title');
  check(
    Number.isInteger(page) && page >= 1 && page <= MAX_PAGE,
    `the page must have room for 1 to ${MAX_PAGE} words, not ${page}`,
  );
  check(
    Number.isInteger(cheapest) && cheapest >= 1,
    `the cheapest airtight contract must have a whole number of words, not ${cheapest}`,
  );
  check(Array.isArray(words), 'the level needs a list of words');

  const village = compileVillage(data.village);
  checkMap(village, map, check);
  const sentences = listSentences(village, words);
  words.forEach((word, i) => {
    check(words.indexOf(word) === i, `the word tile "${word}" is there twice`);
    check(
      sentences.some(({ tiles }) => tiles.includes(word)),
      `the word tile "${word}" fits into no clause that these words can make`,
    );
  });
  return { id, title, village, words, page, cheapest, map, sentences };
}

function checkMap(
  village: Village,
  map: LevelData['map'],
  check: (condition: boolean, message: string) => void,
): void {
  check(typeof map === 'object' && map !== null, 'the level needs a map');
  for (const id of Object.keys(map)) {
    check(village.placeIds.includes(id), `the map shows "${id}", which is no place in the village`);
  }
  const taken = new Map<string, string>();
  for (const id of village.placeIds) {
    const spot = Object.hasOwn(map, id) ? map[id] : undefined;
    check(
      Array.isArray(spot) && spot.length === 2 &&
        [COLUMNS, MAX_ROWS].every((end, i) => Number.isInteger(spot[i]) && spot[i] >= 0 && spot[i] < end),
      `the map must give "${id}" a column from 0 to ${COLUMNS - 1} and a row from 0 to ${MAX_ROWS - 1}`,
    );
    const key = spot!.join();
    check(!taken.has(key), `the map shows "${id}" and "${taken.get(key)}" in the same spot`);
    taken.set(key, id);
  }
}
