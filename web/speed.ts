/** What the measuring page measures, and how it reports the results. Nothing here knows about the screen. */
import { readText, RULES_VERSION, type Level, type LevelData, type Verdict } from '../engine/index.ts';
import type { Question } from './answer.ts';

export interface Trial {
  readonly name: string;
  readonly contract: readonly string[];
  readonly demons: 1 | 2;
  /** How often to measure it. */
  readonly times: number;
}

export interface Result {
  readonly trial: Trial;
  readonly verdict: Verdict;
  /** From handing over the contract to getting the answer, in milliseconds, for every time. */
  readonly took: readonly number[];
}

const ALTAR = 'When the pact ends, the crown shall lie upon the altar.';
const KING = 'When the pact ends, the king shall wear the crown.';
const FOUR = 'When the pact ends, four shall kneel in the chapel.';
const ROOFS = 'No roof shall burn.';
const MILL = 'The mill shall not burn.';
const MILLER = 'The miller shall not die.';
const NO_KEEP = 'The demon shall not enter the keep.';
const NO_CHAPEL = 'The demon shall not enter the chapel.';

/** On the test level. */
export const TRIALS: readonly Trial[] = [
  { name: 'Empty page', contract: [], demons: 1, times: 5 },
  { name: 'Opening contract', contract: [ALTAR], demons: 1, times: 5 },
  { name: 'Impossible contract', contract: [MILLER, ALTAR, KING], demons: 1, times: 5 },
  { name: 'Airtight contract', contract: [KING, FOUR, ROOFS], demons: 1, times: 5 },
  { name: 'Two demons, airtight for one', contract: [KING, FOUR, ROOFS], demons: 2, times: 3 },
  { name: 'Two demons, more than the search allows', contract: [KING, FOUR, MILL], demons: 2, times: 3 },
  // The slowest found so far: a whole search, and then one for the clash that stops at the limit.
  { name: 'Two demons, impossible contract', contract: [NO_KEEP, NO_CHAPEL, ALTAR], demons: 2, times: 3 },
];

export function questionFor({ contract, demons }: Trial, data: LevelData, level: Level): Question {
  return {
    village: { ...data.village, demons: { ...data.village.demons, count: demons } },
    clauses: contract.map((text) => readText(level.sentences, text)!.clause),
  };
}

export function median(numbers: readonly number[]): number {
  const sorted = [...numbers].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

export function seconds(ms: number): string {
  return `${(ms / 1000).toFixed(2)} s`;
}

export interface Device {
  /** What the person calls it. */
  readonly name: string;
  readonly browser: string;
  readonly cores: number | undefined;
}

/** The results as text that can be sent to somebody. */
export function report({ name, browser, cores }: Device, results: readonly Result[], disturbed: boolean, problem: string | null): string {
  return [
    `Phone: ${name.trim() || 'not said'}`,
    `Browser: ${browser}`,
    `Processor cores: ${cores ?? 'unknown'}`,
    `Rules version: ${RULES_VERSION}`,
    ...results.map(({ trial, verdict, took }) =>
      `${trial.name}: usually ${seconds(median(took))}, at worst ${seconds(Math.max(...took))} (${took.length} times, ${verdict})`),
    ...(problem !== null ? [`It stopped early. ${problem}`] : []),
    ...(disturbed ? ['The page was out of sight for a while, so these numbers may be wrong.'] : []),
  ].join('\n');
}
