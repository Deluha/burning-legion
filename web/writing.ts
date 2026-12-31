/** The page of the contract while it is being written. Nothing here knows about the screen. */
import { contractWords, nextTiles, readTiles, type Level, type Sentence } from '../engine/index.ts';

export interface Page {
  readonly contract: readonly Sentence[];
  /** The tiles of the clause being written. */
  readonly draft: readonly string[];
}

export interface Writing extends Page {
  /** Every earlier state of the page, for undoing. */
  readonly past: readonly Page[];
}

export const EMPTY: Writing = { contract: [], draft: [], past: [] };

/** The page as the player finds it. */
export function openPage(level: Level): Writing {
  return { ...EMPTY, contract: level.opening };
}

export function sameContract(a: readonly Sentence[], b: readonly Sentence[]): boolean {
  return a.length === b.length && a.every(({ text }, i) => text === b[i]!.text);
}

/** Whether the clause being written is finished, and if so, what keeps it off the page. */
export type Draft = 'unfinished' | 'fits' | 'said already' | 'no room';

export function judgeDraft(level: Level, { contract, draft }: Page): Draft {
  const sentence = readTiles(level.sentences, draft);
  if (!sentence) return 'unfinished';
  if (contract.some(({ text }) => text === sentence.text)) return 'said already';
  return contractWords(contract) + sentence.words > level.page ? 'no room' : 'fits';
}

/** Lays down one more tile. A clause that can't go on is written down at once, if it may be. */
export function addTile(level: Level, now: Writing, tile: string): Writing {
  if (!nextTiles(level.sentences, now.draft).includes(tile)) return now;
  const page = { contract: now.contract, draft: [...now.draft, tile] };
  const done = nextTiles(level.sentences, page.draft).length === 0 && judgeDraft(level, page) === 'fits';
  return turn(now, done ? written(level, page) : page);
}

/** Writes down a finished clause. */
export function writeDown(level: Level, now: Writing): Writing {
  return judgeDraft(level, now) === 'fits' ? turn(now, written(level, now)) : now;
}

/** Strikes out one clause. */
export function strikeOut(now: Writing, index: number): Writing {
  if (index < 0 || index >= now.contract.length) return now;
  return turn(now, { contract: now.contract.filter((_, i) => i !== index), draft: now.draft });
}

export function undo(now: Writing): Writing {
  const last = now.past.at(-1);
  return last ? { ...last, past: now.past.slice(0, -1) } : now;
}

function written(level: Level, { contract, draft }: Page): Page {
  return { contract: [...contract, readTiles(level.sentences, draft)!], draft: [] };
}

function turn({ contract, draft, past }: Writing, page: Page): Writing {
  return { contract: page.contract, draft: page.draft, past: [...past, { contract, draft }] };
}
