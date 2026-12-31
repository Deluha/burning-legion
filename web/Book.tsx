import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  compileLevel, compileVillage, contractWords, describeEvent, describeHow, nextTiles, tell,
  type LevelData, type Sentence, type Situation, type Story, type Village,
} from '../engine/index.ts';
import type { Answer } from './answer.ts';
import { ask } from './demon.ts';
import { heldDear, losses } from './losses.ts';
import { RULES_OF_READING, villageLore } from './lore.ts';
import { Picture } from './Picture.tsx';
import { addTile, EMPTY, judgeDraft, sameContract, strikeOut, undo, writeDown, type Writing } from './writing.ts';

/** A contract the demon has read. */
interface Sealed {
  readonly contract: readonly Sentence[];
  readonly answer: Answer;
}

/** What the picture shows: which story, and the end of which hour. Hour 0 is the start. */
interface View {
  readonly of: 'ordinary' | 'plan';
  readonly hour: number;
}

export function Book({ data }: { data: LevelData }) {
  const level = useMemo(() => compileLevel(data), [data]);
  const ordinary = useMemo(() => {
    const quiet = { ...data.village, demons: { ...data.village.demons, count: 0 } };
    return tell(compileVillage(quiet), []);
  }, [data]);

  const [writing, setWriting] = useState<Writing>(EMPTY);
  const [sealed, setSealed] = useState<Sealed | null>(null);
  const [view, setView] = useState<View>({ of: 'ordinary', hour: 0 });
  /** How many futures the demon has considered, while it is reading. */
  const [reading, setReading] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  const sealedAt = useRef(0);
  const tiles = useRef<HTMLDivElement>(null);
  const holdStill = useStillness(tiles);
  const refocus = useFocusKeeper();
  const verdict = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (sealed || failed) verdict.current?.focus();
  }, [sealed, failed]);

  const { contract, draft, past } = writing;
  const busy = reading !== null;
  const change = (next: Writing, ...focus: string[]): void => {
    setWriting(next);
    refocus(...focus, '.tile:enabled', '#seal:enabled', '#undo:enabled');
  };

  /** For changes above or among the tiles, which would otherwise move away under a finger. */
  const changeInPlace = (next: Writing, ...focus: string[]): void => {
    holdStill();
    change(next, ...focus);
  };

  const seal = (event: Event): void => {
    sealedAt.current = event.timeStamp;
    setReading(0);
    setFailed(false);
    refocus('#stop');
    stop.current = ask(
      { village: data.village, clauses: contract.map(({ clause }) => clause) },
      {
        onConsidered: setReading,
        onAnswer(answer) {
          setReading(null);
          setSealed({ contract, answer });
          setView({ of: answer.plan ? 'plan' : 'ordinary', hour: 0 });
        },
        onFailure() {
          setReading(null);
          setSealed(null);
          setView({ of: 'ordinary', hour: 0 });
          setFailed(true);
        },
      },
    );
  };
  const stopReading = (event: Event): void => {
    // The second half of a double tap on "Seal", which was here a moment ago.
    if (event.timeStamp - sealedAt.current < 500) return;
    stop.current?.();
    setReading(null);
    refocus('#seal:enabled');
  };

  const plan = sealed?.answer.plan ?? null;
  const story = view.of === 'plan' && plan ? plan.story : ordinary;
  const amended = sealed !== null && !sameContract(sealed.contract, contract);

  return (
    <main>
      <header>
        <p class="running-title">To the Letter</p>
        <h1>{level.title}</h1>
      </header>

      <div class="pages">
        <section class="page" aria-labelledby="village-title">
          {(sealed || failed) && (
            <div class="verdict">
              <h2 id="verdict" ref={verdict} tabIndex={-1}>{sealed ? VERDICTS[sealed.answer.verdict] : 'The demon didn’t answer'}</h2>
              {sealed ? <Verdict level={level} sealed={sealed} /> : <p>Something went wrong while it was reading. Seal the contract again.</p>}
              {amended && <p><em>This was the contract you sealed last. You have changed it since.</em></p>}
            </div>
          )}

          <h2 id="village-title">The village</h2>
          <div class="row">
            <button type="button" aria-pressed={view.of === 'ordinary'} onClick={() => setView({ of: 'ordinary', hour: 0 })}>
              Watch an ordinary day
            </button>
            {plan && (
              <button type="button" aria-pressed={view.of === 'plan'} onClick={() => setView({ of: 'plan', hour: 0 })}>
                Watch the demon
              </button>
            )}
          </div>
          <Picture level={level} now={story.situations[view.hour]!} />
          <Hours village={level.village} story={story} hour={view.hour} onHour={(hour) => setView({ ...view, hour })} />

          <h3>What you hold dear</h3>
          <table>
            <thead><tr><th scope="col">Loss</th><th scope="col">Harm</th></tr></thead>
            <tbody>
              {heldDear(level.village).map(({ text, harm }) => <tr key={text}><td>{text}</td><td>{harm}</td></tr>)}
            </tbody>
          </table>
        </section>

        <section class="page" aria-labelledby="contract-title">
          <h2 id="contract-title">Your contract</h2>
          <p id="count"><strong>{contractWords(contract)}</strong> of {level.page} words</p>
          {contract.length === 0 && <p>The page is empty. Whatever you don’t forbid, the demon may do.</p>}
          <ol class="clauses">
            {contract.map((sentence, i) => (
              <li key={sentence.text}>
                <div class="clause">
                  <span>{sentence.text}</span>
                  <button
                    type="button" class="strike" disabled={busy} aria-label={`Strike out: ${sentence.text}`}
                    onClick={() => change(strikeOut(writing, i), `li:nth-child(${i + 1}) .strike`, `li:nth-child(${i}) .strike`)}
                  >
                    Strike out
                  </button>
                </div>
                {sealed && <Note sealed={sealed} sentence={sentence} demons={level.village.demons} />}
              </li>
            ))}
          </ol>

          <h3>Write a clause</h3>
          <p class="draft" role="status">
            {draft.length > 0 ? `${draft.join(' ')} …` : <span class="hint">Choose a word to begin.</span>}
          </p>
          <DraftProblem writing={writing} level={level} busy={busy} onWrite={() => changeInPlace(writeDown(level, writing))} />
          <div ref={tiles} class="tiles" role="group" aria-label="Words">
            {level.words.map((word) => (
              <button
                key={word} type="button" class="tile"
                disabled={busy || !nextTiles(level.sentences, draft).includes(word)}
                onClick={() => changeInPlace(addTile(level, writing, word))}
              >
                {word}
              </button>
            ))}
          </div>

          <div class="row deeds">
            <button id="undo" type="button" disabled={busy || past.length === 0} onClick={() => changeInPlace(undo(writing), '#undo:enabled')}>
              Undo
            </button>
            {busy ? (
              <button key="stop" id="stop" type="button" onKeyDown={ignoreHeldKey} onClick={stopReading}>Stop</button>
            ) : (
              <button key="seal" id="seal" type="button" onKeyDown={ignoreHeldKey} disabled={draft.length > 0} onClick={seal}>Seal the contract</button>
            )}
          </div>
          {!busy && draft.length > 0 && <p class="hint">Finish the clause or undo it before you seal.</p>}
          {busy && <p id="reading">The demon is reading. Futures considered: {count(reading)}</p>}
        </section>

        <section class="page" aria-labelledby="rules-title">
          <h2 id="rules-title">Rules of reading</h2>
          <p>The demon obeys every word, and it may only twist your words in the ways printed here.</p>
          <ol>
            {RULES_OF_READING.map(([rule, example]) => <li key={rule}><strong>{rule}</strong> {example}</li>)}
          </ol>
          <h3>What everyone here knows</h3>
          <ul>{villageLore(level.village).map((fact) => <li key={fact}>{fact}</li>)}</ul>
        </section>
      </div>
    </main>
  );
}

const VERDICTS: Readonly<Record<Answer['verdict'], string>> = {
  leaky: 'Your contract leaks',
  impossible: 'Your contract is impossible',
  airtight: 'Your contract is airtight',
  'too big': 'The demon lost its way',
};

function Verdict({ level, sealed: { contract, answer } }: { level: { village: Village; cheapest: number }; sealed: Sealed }) {
  const { verdict, harm, considered, plan, clash } = answer;
  const futures = `The demon considered ${count(considered)} futures`;
  switch (verdict) {
    case 'leaky':
      return (
        <>
          <p>{futures}, and chose the one that does the most harm: <strong>{harm}</strong>.</p>
          <ul>{losses(level.village, plan!.story.situations.at(-1)!).map(({ text }) => <li key={text}>{sentence(text)}</li>)}</ul>
        </>
      );
    case 'airtight':
      return (
        <>
          <p>{futures}, and every one that keeps your word is harmless. You have won.</p>
          <p>
            {contractWords(contract) > level.cheapest
              ? 'A shorter airtight contract exists.'
              : 'No shorter contract is airtight.'}
          </p>
        </>
      );
    case 'impossible':
      return (
        <>
          <p>{futures}, and none keeps every clause. So the contract binds nothing, and the demon goes free.</p>
          {Array.isArray(clash) && (
            <>
              <p>{clash.length === 1 ? 'This clause can never be kept:' : 'These clauses can’t all be kept:'}</p>
              <ul>{clash.map((i: number) => <li key={i}>{contract[i]!.text}</li>)}</ul>
            </>
          )}
        </>
      );
    case 'too big':
      return <p>There were too many futures to search, so nothing is known about this contract. Try another.</p>;
  }
}

/** How the demon kept a clause, for a clause that was in the contract it read last. */
function Note({ sealed, sentence: { text }, demons }: { sealed: Sealed; sentence: Sentence; demons: number }) {
  const { plan } = sealed.answer;
  const index = sealed.contract.findIndex((each) => each.text === text);
  if (!plan || index < 0) return null;
  const { how, events } = plan.kept[index]!;
  const shown = events.map((n) => plan.story.events[n]!).map((event) => `${describeEvent(event, demons)} in hour ${event.hour}`);
  return <p class="note">{describeHow(how)}{shown.length > 0 && `: ${shown.join(', ')}`}.</p>;
}

function DraftProblem({ level, writing, busy, onWrite }: {
  level: ReturnType<typeof compileLevel>; writing: Writing; busy: boolean; onWrite: () => void;
}) {
  const state = judgeDraft(level, writing);
  // Nearly always a finished clause has gone onto the page by itself.
  if (state === 'unfinished') return null;
  return (
    <p role="alert">
      {state === 'no room' && 'There is no room for this clause. Strike out another, or undo.'}
      {state === 'said already' && 'The page says this already. Undo to write something else.'}
      {state === 'fits' && <button type="button" id="write" disabled={busy} onClick={onWrite}>Write it down</button>}
    </p>
  );
}

function Hours({ village, story, hour, onHour }: {
  village: Village; story: Story; hour: number; onHour: (hour: number) => void;
}) {
  const last = story.situations.length - 1;
  const lines = (of: number): string[] =>
    story.events.filter((event) => event.hour === of).map((event) => sentence(describeEvent(event, village.demons)));
  return (
    <>
      <div class="row hours">
        <button type="button" aria-disabled={hour === 0} onClick={() => hour > 0 && onHour(hour - 1)}>Earlier</button>
        <span>{hour === 0 ? 'The start' : `Hour ${hour} of ${last}`}</span>
        <button type="button" aria-disabled={hour === last} onClick={() => hour < last && onHour(hour + 1)}>Later</button>
      </div>
      <div class="events" role="status">
        {hour === 0 ? <p>Press “Later” to see each hour.</p>
          : lines(hour).length === 0 ? <p>Hour {hour}: nothing happens.</p>
          : lines(hour).map((line, i) => <p key={i}>{line}</p>)}
        <p class="gone">{gone(village, story.situations[hour]!)}</p>
      </div>
      <details>
        <summary>The whole pact in words</summary>
        <ol>
          {story.situations.slice(1).map((_, i) => <li key={i}>{lines(i + 1).join(' ') || 'Nothing happens.'}</li>)}
        </ol>
      </details>
    </>
  );
}

/** Those the picture can't show any more. */
function gone(v: Village, { people, wolf, crown }: Situation): string {
  const owner = v.owner === null ? null : v.personIds[v.owner]!;
  const dead = Object.keys(people).filter((who) => people[who]!.is === 'dead');
  return [
    dead.length > 0 ? `Dead: ${dead.join(', ')}.` : '',
    owner !== null && crown?.is === 'worn' && dead.includes(owner) ? `The ${owner} still wears the crown.` : '',
    wolf?.is === 'dead' ? 'The wolf is dead.' : wolf?.is === 'sheep' ? 'The wolf is a sheep.' : '',
  ].filter((each) => each !== '').join(' ');
}

function sentence(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}

function count(futures: number): string {
  return futures.toLocaleString('en');
}

/**
 * A button that has just been pressed may vanish or be disabled, and then the keyboard is left
 * nowhere. Returns a function that says where to go in that case: the first of these that is there.
 */
function useFocusKeeper(): (...selectors: string[]) => void {
  const wanted = useRef<string[]>([]);
  useLayoutEffect(() => {
    if (wanted.current.length === 0) return;
    const now = document.activeElement;
    if (!now || now === document.body || now.matches(':disabled')) {
      for (const selector of wanted.current) {
        const target = document.querySelector<HTMLElement>(selector);
        if (!target) continue;
        // Without this, the page would jump under a finger.
        target.focus({ preventScroll: !byKeyboard });
        break;
      }
    }
    wanted.current = [];
  });
  return (...selectors) => {
    wanted.current = selectors;
  };
}

/** Returns a function to call before a change, so that this element stays where it is on the screen. */
function useStillness(element: { readonly current: HTMLElement | null }): () => void {
  const before = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (before.current === null || !element.current) return;
    scrollBy(0, element.current.getBoundingClientRect().top - before.current);
    before.current = null;
  });
  return () => {
    before.current = byKeyboard ? null : (element.current?.getBoundingClientRect().top ?? null);
  };
}

/** Holding Enter would otherwise seal and stop in turn. */
function ignoreHeldKey(event: KeyboardEvent): void {
  if (event.repeat && event.key === 'Enter') event.preventDefault();
}

let byKeyboard = false;
addEventListener('keydown', () => { byKeyboard = true; }, true);
addEventListener('pointerdown', () => { byKeyboard = false; }, true);
