import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  compileLevel, compileVillage, contractWords, describeEvent, nextTiles, tell,
  type LevelData, type Sentence, type Situation, type Story, type Village,
} from '../engine/index.ts';
import type { Answer } from './answer.ts';
import { Rabbit, Snail, Vine, WaxSeal } from './art.tsx';
import { ask } from './demon.ts';
import { Leaf } from './Leaf.tsx';
import { heldDear, losses } from './losses.ts';
import { RULES_OF_READING, villageLore } from './lore.ts';
import { marginNote } from './margin.ts';
import { endOfHour, listMoments, type Moment } from './performance.ts';
import { Picture } from './Picture.tsx';
import { addTile, judgeDraft, openPage, sameContract, strikeOut, undo, writeDown, type Writing } from './writing.ts';

/** A contract the demon has read. */
interface Sealed {
  readonly contract: readonly Sentence[];
  readonly answer: Answer;
}

/** What the picture shows: which story, and which of its moments. */
interface View {
  readonly of: 'ordinary' | 'plan';
  readonly at: number;
  /** Goes up whenever a story is started again. */
  readonly showing: number;
}

/** How long the picture rests on a moment while it plays, in milliseconds. */
const BEAT = 1200;
const QUIET = 600;

export function Book({ data }: { data: LevelData }) {
  const level = useMemo(() => compileLevel(data), [data]);
  const ordinary = useMemo(() => {
    const quiet = { ...data.village, demons: { ...data.village.demons, count: 0 } };
    return tell(compileVillage(quiet), []);
  }, [data]);

  const [writing, setWriting] = useState<Writing>(() => openPage(level));
  const [sealed, setSealed] = useState<Sealed | null>(null);
  const [view, setView] = useState<View>({ of: 'ordinary', at: 0, showing: 0 });
  /** Whether the story runs by itself. It waits while the page is burning. */
  const [playing, setPlaying] = useState<'no' | 'yes' | 'waiting'>('no');
  /** The sealed page while it lies over the village, before it has burned or been set aside. */
  const [leaf, setLeaf] = useState<Sealed | null>(null);
  /** How many futures the demon has considered, while it is reading. */
  const [reading, setReading] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  const sealedAt = useRef(0);
  const amendedAt = useRef(-Infinity);
  const tiles = useRef<HTMLDivElement>(null);
  const holdStill = useStillness(tiles);
  const refocus = useFocusKeeper();
  const verdict = useRef<HTMLHeadingElement>(null);
  const stage = useRef<HTMLElement>(null);
  const picture = useRef<HTMLDivElement>(null);
  const inSight = useInSight(picture);
  useEffect(() => {
    if (!sealed && !failed) return;
    stage.current?.scrollIntoView({ block: 'start' });
    verdict.current?.focus({ preventScroll: true });
  }, [sealed, failed]);

  const { contract, draft, past } = writing;
  const busy = reading !== null;
  const change = (next: Writing, ...focus: string[]): void => {
    setWriting(next);
    refocus(...focus, '.tile:enabled', '#seal:enabled', '#undo:enabled');
  };
  /** The second half of a double tap on "Amend", which has just brought the contract under the finger. */
  const slipped = (event: Event): boolean => event.timeStamp - amendedAt.current < 500;

  /** For changes above or among the tiles, which would otherwise move away under a finger. */
  const changeInPlace = (next: Writing, ...focus: string[]): void => {
    holdStill();
    change(next, ...focus);
  };

  const show = (of: View['of'], play: typeof playing): void => {
    setView(({ showing }) => ({ of, at: 0, showing: showing + 1 }));
    setPlaying(play);
  };

  /** Starts a story because the player asked for it, so they have to be able to see it. */
  const watch = (of: View['of']): void => {
    show(of, prefersStillness() ? 'no' : 'yes');
    showPicture();
  };
  const showPicture = (): void => {
    setLeaf(null);
    picture.current?.scrollIntoView({ block: 'nearest' });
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
          const read = { contract, answer };
          setSealed(read);
          const calm = prefersStillness();
          setLeaf(calm || answer.verdict === 'too big' ? null : read);
          show(answer.plan ? 'plan' : 'ordinary', answer.plan && !calm ? 'waiting' : 'no');
        },
        onFailure() {
          setReading(null);
          setSealed(null);
          setLeaf(null);
          show('ordinary', 'no');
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
  const moments = useMemo(() => listMoments(story), [story]);
  const moment = moments[view.at]!;
  const ended = view.at === moments.length - 1;
  const amended = sealed !== null && !sameContract(sealed.contract, contract);
  const free = sealed?.answer.verdict === 'impossible';

  useEffect(() => {
    if (playing !== 'yes' || !inSight) return;
    if (ended) return setPlaying('no');
    const timer = setTimeout(
      () => setView((now) => ({ ...now, at: now.at + 1 })),
      moment.events.length > 0 || view.at === 0 ? BEAT : QUIET,
    );
    return () => clearTimeout(timer);
  }, [playing, inSight, view, ended]);

  const goTo = (at: number): void => {
    setLeaf(null);
    setPlaying('no');
    setView((now) => ({ ...now, at }));
  };
  const play = (): void => {
    if (playing !== 'no') return goTo(view.at);
    showPicture();
    if (ended) show(view.of, 'yes');
    else setPlaying('yes');
  };
  /** Goes back to the hour a margin note is about. */
  const showHour = (hour: number): void => {
    goTo(endOfHour(listMoments(plan!.story), hour));
    setView((now) => ({ ...now, of: 'plan' }));
    picture.current?.scrollIntoView({ block: 'start' });
    stage.current?.querySelector<HTMLElement>('#hour')?.focus({ preventScroll: true });
  };

  /** Takes the player to the contract. */
  const amend = (event: Event): void => {
    amendedAt.current = event.timeStamp;
    const title = document.querySelector<HTMLElement>('#contract-title')!;
    title.scrollIntoView({ block: 'start' });
    title.focus({ preventScroll: true });
  };

  return (
    <main>
      <header>
        <p class="running-title">To the Letter</p>
        <h1>{level.title}</h1>
        <svg class="vine" viewBox="0 0 300 14" aria-hidden="true"><Vine length={300} /></svg>
      </header>

      <div class="pages">
        <section ref={stage} class="page stage" aria-labelledby={sealed || failed ? 'verdict' : 'village-title'}>
          {sealed || failed ? (
            <div key="verdict" class={`verdict ${sealed?.answer.verdict ?? ''}`}>
              {sealed?.answer.verdict === 'airtight' && <svg class="won" viewBox="-30 -30 60 60" aria-hidden="true"><WaxSeal gold /></svg>}
              <h2 id="verdict" ref={verdict} tabIndex={-1}>{sealed ? VERDICTS[sealed.answer.verdict] : 'The demon didn’t answer'}</h2>
              {sealed ? <Verdict level={level} sealed={sealed} /> : <p>Something went wrong while it was reading. Seal the contract again.</p>}
              {amended && <p><em>This was the contract you sealed last. You have changed it since.</em></p>}
            </div>
          ) : (
            <div key="brief" class="brief">
              <h2 id="village-title">The village</h2>
              <p>{level.brief}</p>
              <p>
                It will obey every word of its contract, and do all the harm those words still allow.
                {level.opening.length > 0 && ' Somebody has already written one. Seal it, and see what the demon does.'}
              </p>
              <button type="button" onClick={amend}>{level.opening.length > 0 ? 'Read the contract' : 'Write the contract'}</button>
            </div>
          )}

          {/* Without its key, the verdict would take over this element when it appears. */}
          <div key="picture" ref={picture} class="frame">
            <Picture
              key={view.showing} level={level} moments={moments} at={view.at} events={story.events}
              hours={level.village.hours} ledge={view.of === 'plan' ? 'empty' : free ? 'awake' : 'asleep'}
              waiting={playing === 'waiting'} lively={playing === 'yes' && inSight}
            />
          </div>
          <Hours moments={moments} at={view.at} last={level.village.hours} playing={playing !== 'no'} onGo={goTo} onPlay={play} />
          <Caption village={level.village} story={story} moments={moments} at={view.at} live={playing === 'no' || ended} />
          <div class="row stories">
            <button type="button" aria-pressed={view.of === 'ordinary'} onClick={() => watch('ordinary')}>
              Watch an ordinary day
            </button>
            {plan && (
              <button type="button" aria-pressed={view.of === 'plan'} onClick={() => watch('plan')}>
                Watch the demon
              </button>
            )}
            {sealed && sealed.answer.verdict !== 'airtight' && <button type="button" onClick={amend}>Amend the contract</button>}
          </div>
          <Ledger village={level.village} now={view.of === 'plan' ? moment.now : null} ended={ended} />
          <details>
            <summary>The whole pact in words</summary>
            <ol>
              {story.situations.slice(1).map((_, i) => <li key={i}>{linesOf(level.village, story, i + 1).join(' ') || 'Nothing happens.'}</li>)}
            </ol>
          </details>

          {leaf && (
            <Leaf
              key={view.showing} contract={leaf.contract} holds={leaf.answer.verdict === 'airtight'}
              onDone={() => {
                setLeaf(null);
                setPlaying((now) => (now === 'waiting' ? 'yes' : now));
              }}
            />
          )}
        </section>

        <section class="page" aria-labelledby="contract-title">
          <h2 id="contract-title" tabIndex={-1}>Your contract</h2>
          <p id="count"><strong>{contractWords(contract)}</strong> of {level.page} words</p>
          {contract.length === 0 && <p>The page is empty. Whatever you don’t forbid, the demon may do.</p>}
          <ol class="clauses">
            {contract.map((sentence, i) => (
              <li key={sentence.text}>
                <div class="clause">
                  <span>{sentence.text}</span>
                  <button
                    type="button" class="strike" disabled={busy} aria-label={`Strike out: ${sentence.text}`}
                    onClick={(event) => !slipped(event) && change(strikeOut(writing, i), `li:nth-child(${i + 1}) .strike`, `li:nth-child(${i}) .strike`)}
                  >
                    Strike out
                  </button>
                </div>
                {sealed && <Note village={level.village} sealed={sealed} sentence={sentence} contract={contract} onHour={showHour} />}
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
                onClick={(event) => !slipped(event) && changeInPlace(addTile(level, writing, word))}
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
          <svg class="jest" viewBox="0 0 150 40" aria-hidden="true">
            <path class="ledge" d="M4 38Q40 36 75 38T146 37" />
            <g transform="translate(40 37)"><Snail /></g>
            <g transform="translate(110 37)"><Rabbit /></g>
          </svg>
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
  const { verdict, harm, considered, clash } = answer;
  const futures = `The demon considered ${count(considered)} futures`;
  switch (verdict) {
    case 'leaky':
      return (
        <p>{futures}, and chose the one that does the most harm: <strong>{harm}</strong>.</p>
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

/** What the demon wrote beside a clause, if it was in the contract it read last. */
function Note({ village, sealed, sentence: { text }, contract, onHour }: {
  village: Village; sealed: Sealed; sentence: Sentence; contract: readonly Sentence[]; onHour: (hour: number) => void;
}) {
  const { plan, clash } = sealed.answer;
  const index = sealed.contract.findIndex((each) => each.text === text);
  if (index < 0) return null;
  if (Array.isArray(clash) && clash.includes(index)) {
    const allHere = clash.every((i) => contract.some((each) => each.text === sealed.contract[i]!.text));
    return (
      <p class="note">
        {clash.length === 1 ? 'Nobody could keep this.'
          : !allHere ? 'Nobody could keep this together with what you have struck out.'
          : `Nobody could keep this together with the ${clash.length === 2 ? 'other clause' : 'other clauses'} marked like it.`} So I owe you nothing. <small>(Rule 5)</small>
      </p>
    );
  }
  if (!plan) return null;
  const kept = plan.kept[index]!;
  const note = marginNote(village, sealed.contract[index]!.clause, kept, plan.story);
  return (
    <div class="noted">
      <p class="note">{note.text}{note.rule !== null && <small> (Rule {note.rule})</small>}</p>
      {note.hour !== null && (
        <button type="button" class="hour-of" onClick={() => onHour(note.hour!)}>See hour {note.hour}</button>
      )}
    </div>
  );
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

/** What happens in this hour, up to this moment. Takes as much room as the story's longest hour. */
function Caption({ village, story, moments, at, live }: {
  village: Village; story: Story; moments: readonly Moment[]; at: number; live: boolean;
}) {
  const { hour, now, last } = moments[at]!;
  const beats = moments.flatMap((moment, i) => (moment.hour === hour && i <= at ? [{ i, events: moment.events }] : []));
  const lines = beats.flatMap(({ i, events }) => events.map((n) => ({ n, new: i === at, event: story.events[n]! })));
  const ending = now.demons.length > 0 ? 'The pact ends.' : 'The day ends.';
  return (
    <div class="caption">
      <div class="events" role="status" aria-live={live ? 'polite' : 'off'}>
        {hour === 0 && <p>{opening(now)}</p>}
        {hour > 0 && lines.length === 0 && <p>Hour {hour}: nothing happens.</p>}
        {lines.map((line) => <p key={line.n} class={line.new ? 'new' : 'past'}>{sentence(describeEvent(line.event, village.demons))}</p>)}
        {last && <p class="gone">{gone(village, now)}</p>}
        {at === moments.length - 1 && <p>{ending}</p>}
      </div>
      {/* Every hour, unseen and unheard, one on top of the other. The style sheet writes the text. */}
      {story.situations.slice(1).map((situation, i, all) => (
        <div key={i} class="room" aria-hidden="true">
          {[...linesOf(village, story, i + 1), gone(village, situation), i === all.length - 1 ? ending : '']
            .filter((line) => line !== '').map((line, n) => <p key={n} data-line={line} />)}
        </div>
      ))}
    </div>
  );
}

function opening({ demons }: Situation): string {
  return demons.length === 0 ? 'An ordinary day begins.'
    : demons.length === 1 ? 'The demon climbs out of the margin.' : 'The demons climb out of the margin.';
}

function Hours({ moments, at, last, playing, onGo, onPlay }: {
  moments: readonly Moment[]; at: number; last: number; playing: boolean; onGo: (at: number) => void; onPlay: () => void;
}) {
  const { hour, last: hourOver } = moments[at]!;
  const end = moments.length - 1;
  return (
    <div class="hours">
      <label>
        <span>{hour === 0 ? 'The start' : `Hour ${hour} of ${last}`}</span>
        <input
          id="hour" type="range" min={0} max={last} step={1} value={hour} aria-label="Hour"
          aria-valuetext={hour === 0 ? 'The start' : `Hour ${hour} of ${last}`}
          onInput={({ currentTarget }) => onGo(endOfHour(moments, Number(currentTarget.value)))}
        />
      </label>
      <div class="row">
        <button type="button" aria-disabled={at === 0} onClick={() => at > 0 && onGo(endOfHour(moments, hour - 1))}>Earlier</button>
        <button id="play" type="button" onClick={onPlay}>{playing ? 'Pause' : at === end ? 'Play again' : 'Play'}</button>
        <button type="button" aria-disabled={at === end} onClick={() => at < end && onGo(endOfHour(moments, hourOver ? hour + 1 : hour))}>Later</button>
      </div>
    </div>
  );
}

/** What the player holds dear, and while the demon acts, how much of it is gone. */
function Ledger({ village, now, ended }: { village: Village; now: Situation | null; ended: boolean }) {
  // The crown is only lost once the pact has ended without it.
  const lost = now ? losses(village, now).filter(({ kind }) => ended || kind !== 'crown') : [];
  return (
    <>
      <h3>What you hold dear</h3>
      <table>
        <thead><tr><th scope="col">Loss</th><th scope="col">Harm</th></tr></thead>
        <tbody>
          {heldDear(village).map(({ kind, text, harm }) => {
            const these = lost.filter((each) => each.kind === kind);
            return (
              <tr key={kind}>
                <td>
                  {text}
                  {these.map((each) => <strong key={each.text} class="lost">{sentence(each.text)}</strong>)}
                </td>
                <td>{harm}</td>
              </tr>
            );
          })}
        </tbody>
        {now && (
          <tfoot>
            <tr><th scope="row">{ended ? 'Harm done' : 'Harm done so far'}</th><td id="harm">{lost.reduce((sum, { harm }) => sum + harm, 0)}</td></tr>
          </tfoot>
        )}
      </table>
    </>
  );
}

function linesOf(village: Village, { events }: Story, hour: number): string[] {
  return events.filter((event) => event.hour === hour).map((event) => sentence(describeEvent(event, village.demons)));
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

/** Whether most of this element is on the screen, or fills most of it. A story nobody sees shouldn't run on. */
function useInSight(element: { readonly current: Element | null }): boolean {
  const [inSight, setInSight] = useState(true);
  useEffect(() => {
    const picture = element.current!;
    const observer = new IntersectionObserver((entries) => {
      const { intersectionRatio, intersectionRect, rootBounds } = entries.at(-1)!;
      setInSight(intersectionRatio >= 0.5 || intersectionRect.height >= 0.5 * (rootBounds?.height ?? innerHeight));
    }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
    observer.observe(picture);
    return () => observer.disconnect();
  }, []);
  return inSight;
}

/** Then nothing starts by itself, and no page burns. */
function prefersStillness(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Holding Enter would otherwise seal and stop in turn. */
function ignoreHeldKey(event: KeyboardEvent): void {
  if (event.repeat && event.key === 'Enter') event.preventDefault();
}

let byKeyboard = false;
addEventListener('keydown', () => { byKeyboard = true; }, true);
addEventListener('pointerdown', () => { byKeyboard = false; }, true);
