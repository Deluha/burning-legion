/**
 * How clauses are written. A level hands out word tiles, tiles in a row make a sentence, and a
 * sentence stands for one clause and costs as many words as it has.
 *
 * The sentences are the ones in the design document's list of clauses, and no others.
 */
import type { Clause, Moment } from './clauses.ts';
import type { Village } from './village.ts';

export interface Sentence {
  /** The tiles in order, exactly as a level file writes them. */
  readonly tiles: readonly string[];
  /** The same as it stands in the book, with its capital, comma and full stop. */
  readonly text: string;
  /** Its cost. Every word counts, including repeated openings. */
  readonly words: number;
  readonly clause: Clause;
}

const OPENINGS: Readonly<Record<Moment, string>> = {
  'pact ends': 'when the pact ends',
  'bell tolls': 'when the bell tolls',
};

const NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

/**
 * Every sentence these tiles can make about this village, in a fixed order. Without `tiles`,
 * every sentence there is.
 */
export function listSentences(v: Village, tiles?: readonly string[]): Sentence[] {
  const sentences: Sentence[] = [];
  const add = (clause: Clause, ...row: string[]): void => {
    if (tiles && !row.every((tile) => tiles.includes(tile))) return;
    sentences.push({ tiles: row, text: punctuate(row), words: countWords(row), clause });
  };
  const the = (name: string): string => `the ${name}`;
  const atEnd = OPENINGS['pact ends'];

  if (v.owner !== null) {
    const owner = the(v.personIds[v.owner]!);
    for (const when of ['pact ends', 'bell tolls'] as const) {
      if (when === 'bell tolls' && v.bell === null) continue;
      add({ kind: 'crown on altar', when }, OPENINGS[when], 'the crown', 'shall', 'lie upon the altar');
    }
    add({ kind: 'crown worn', when: 'pact ends' }, atEnd, owner, 'shall', 'wear the crown');
  }

  const kneel = (who: string | number, tile: string): void =>
    add({ kind: 'kneel', who, when: 'pact ends' }, atEnd, tile, 'shall', `kneel in the ${v.placeIds[v.chapel]!}`);
  for (const who of v.personIds) kneel(who, the(who));
  kneel('everyone', 'everyone');
  NUMBERS.slice(0, v.personIds.length).forEach((tile, i) => kneel(i + 1, tile));

  for (const from of ['die', 'change'] as const) {
    for (const who of v.personIds) add({ kind: 'spare', who, from }, the(who), 'shall not', from);
    for (const who of ['no one', 'nothing living']) add({ kind: 'spare', who, from }, who, 'shall', from);
  }

  for (const where of ['nothing', 'no roof']) add({ kind: 'no fire', where }, where, 'shall', 'burn');
  v.placeIds.forEach((where, p) => {
    if (v.burns[p]!) add({ kind: 'no fire', where }, the(where), 'shall not', 'burn');
  });

  if (v.bell !== null) add({ kind: 'bell tolls' }, 'the bell', 'shall', 'toll');
  if (v.den !== null) {
    add({ kind: 'wolf stays' }, 'the wolf', 'shall not', 'leave', the(v.placeIds[v.den]!));
    add({ kind: 'spare', who: 'wolf', from: 'die' }, 'the wolf', 'shall not', 'die');
  }

  // There is no clause about the square, because every way leads through it.
  v.placeIds.forEach((where, p) => {
    if (p !== v.square) add({ kind: 'keep out', where }, 'the demon', 'shall not', 'enter', the(where));
  });
  return sentences;
}

/** The tiles that can follow this row, so that it can still become one of these sentences. */
export function nextTiles(sentences: readonly Sentence[], row: readonly string[]): string[] {
  const next = new Set<string>();
  for (const { tiles } of sentences) {
    if (tiles.length > row.length && row.every((tile, i) => tile === tiles[i])) {
      next.add(tiles[row.length]!);
    }
  }
  return [...next];
}

/** The sentence this row of tiles makes, or null if it isn't finished or makes no sense. */
export function readTiles(sentences: readonly Sentence[], row: readonly string[]): Sentence | null {
  return (
    sentences.find(
      ({ tiles }) => tiles.length === row.length && tiles.every((tile, i) => tile === row[i]),
    ) ?? null
  );
}

/** The sentence with this text, whatever its capitals, commas and full stop, or null. */
export function readText(sentences: readonly Sentence[], text: string): Sentence | null {
  const plain = (s: string): string =>
    s.toLowerCase().replace(/[.,\s]+/g, ' ').trim();
  return sentences.find((sentence) => plain(sentence.text) === plain(text)) ?? null;
}

/** What a whole contract costs. */
export function contractWords(contract: readonly Sentence[]): number {
  return contract.reduce((sum, { words }) => sum + words, 0);
}

function punctuate(row: readonly string[]): string {
  const opened = Object.values(OPENINGS).includes(row[0]!);
  const text = row.map((tile, i) => (i === 0 && opened ? `${tile},` : tile)).join(' ');
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}

function countWords(row: readonly string[]): number {
  return row.join(' ').split(/\s+/).length;
}
