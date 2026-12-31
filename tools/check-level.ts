/**
 * Checks a level, or tries a contract on it. See "Checking a level" in README.md.
 *
 * It ends with 0 if all is well, 1 if the level fails, and 2 if it can't do what was asked.
 */
import { readFileSync } from 'node:fs';
import {
  ClauseError, compileLevel, contractWords, describeEvent, describeHow, explain, findClash,
  LevelError, prove, readText, RULES_VERSION, search, tell, VillageError, type Level, type Sentence,
} from '../engine/index.ts';

class UsageError extends Error {}

const USAGE = `Usage:
  npm run level -- <level file>                   find the airtight contracts that fit on the page
  npm run level -- <level file> "<clause>." ...   try a contract made of these clauses`;

function main(args: readonly string[]): number {
  const [file, ...texts] = args;
  if (file === undefined || file.startsWith('-')) throw new UsageError(USAGE);
  const level = readLevel(file);
  console.log(`${level.title} (${level.id}), rules version ${RULES_VERSION}`);
  console.log(
    `${level.words.length} word tiles make ${level.sentences.length} clauses. ` +
      `The page has room for ${level.page} words.\n`,
  );
  return texts.length === 0 ? checkLevel(level) : tryContract(level, texts);
}

function readLevel(file: string): Level {
  let text: string;
  try {
    text = readFileSync(file, 'utf8');
  } catch (error) {
    throw new UsageError(`Can't read ${file}: ${(error as Error).message}`);
  }
  try {
    return compileLevel(JSON.parse(text));
  } catch (error) {
    // A file with something missing altogether fails with one of JavaScript's own errors.
    const known = error instanceof LevelError || error instanceof VillageError;
    const { message } = error as Error;
    throw new UsageError(`${file} is not a level: ${known ? message : `it is damaged or incomplete (${message})`}`);
  }
}

function checkLevel(level: Level): number {
  const { village, sentences, page } = level;
  const fitting = prove(village, sentences, { within: page });
  if (fitting.contracts.length > 0) {
    console.log(`Airtight contracts of up to ${page} words, leaving out any with a clause to spare:`);
    for (const contract of fitting.contracts) printContract(contract);
  }
  if (!fitting.complete) {
    const unknown = fitting.contracts.length > 0 ? 'there may be more' : 'nothing is known';
    console.log(
      `Gave up after ${fitting.searches} searches, so ${unknown}. ` +
        'Either one search was too big, or it took too many.',
    );
    return 1;
  }
  if (fitting.contracts.length > 0) {
    console.log(`Proved with ${fitting.searches} searches.`);
    const cheapest = contractWords(fitting.contracts[0]!);
    if (level.cheapest === cheapest) return 0;
    console.log(`The level file says "cheapest": ${level.cheapest}, but it must be ${cheapest}.`);
    return 1;
  }

  console.log(`No airtight contract fits on the page. Proved with ${fitting.searches} searches.`);
  const any = prove(village, sentences);
  if (any.contracts.length > 0) {
    console.log(any.complete ? 'The cheapest would be:' : 'A longer one would be:');
    for (const contract of any.contracts) printContract(contract);
  } else {
    console.log(any.complete ? 'A longer page would not help.' : 'Gave up looking for a longer one.');
  }
  return 1;
}

function tryContract(level: Level, texts: readonly string[]): number {
  const { village, sentences, page } = level;
  const contract = texts.map((text) => {
    const sentence = readText(sentences, text);
    if (sentence) return sentence;
    const all = sentences.map((each) => `  ${each.text}`).join('\n');
    throw new UsageError(`This level's words can't make "${text}". They can make:\n${all}`);
  });
  const clauses = contract.map(({ clause }) => clause);
  printContract(contract);
  if (contractWords(contract) > page) console.log('It is too long for the page.');

  const { verdict, harm, plan, futures } = search(village, clauses);
  if (verdict === 'too big') {
    console.log('Too big: the search reached its limit, so nothing is known.');
    return 1;
  }
  const considered = `${futures.considered.toLocaleString('en')} futures considered`;
  if (!plan) {
    console.log(`Impossible: no future keeps every clause. ${considered}.`);
    const clash = findClash(village, clauses);
    if (clash === 'too big') console.log('Finding the clauses that clash took too long.');
    else if (clash?.length === 1) console.log('This clause can never be kept:');
    else console.log(`These ${clash!.length} clauses clash:`);
    if (typeof clash === 'object') for (const i of clash!) console.log(`  ${contract[i]!.text}`);
    return 0;
  }

  console.log(
    verdict === 'airtight'
      ? `Airtight: every future it allows is harmless. ${considered}.`
      : `Leaky: the demon can do ${harm} harm. ${considered}.`,
  );
  const { events } = tell(village, plan);
  console.log(verdict === 'airtight' ? '\nThe shortest plan it allows:' : '\nWhat the demon does:');
  for (const event of events) {
    const why = event.cause === null ? '' : `, because ${describeEvent(events[event.cause]!, village.demons)}`;
    console.log(`  Hour ${event.hour}: ${describeEvent(event, village.demons)}${why}.`);
  }
  console.log('\nHow it kept each clause:');
  explain(village, clauses, plan).forEach((kept, i) => {
    const shown = kept.events.map((n) => `${describeEvent(events[n]!, village.demons)} in hour ${events[n]!.hour}`);
    console.log(`  ${contract[i]!.text}\n    ${describeHow(kept.how)}${shown.length > 0 ? `: ${shown.join(', ')}` : ''}.`);
  });
  return 0;
}

function printContract(contract: readonly Sentence[]): void {
  console.log(`  ${contractWords(contract)} words: ${contract.map(({ text }) => text).join(' ')}`);
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  if (!(error instanceof UsageError || error instanceof ClauseError)) throw error;
  console.error(error.message);
  process.exitCode = 2;
}
