/** A page of its own that measures how long the demon reads on this device. The game doesn't link to it. */
import { render } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { compileLevel, type LevelData } from '../engine/index.ts';
import thorns from '../levels/crown-in-the-thorns.json';
import type { Answer } from './answer.ts';
import { ask } from './demon.ts';
import { questionFor, report, TRIALS, type Result, type Trial } from './speed.ts';
import './book.css';

const data = thorns as unknown as LevelData;
const level = compileLevel(data);

/** Asks the demon in the same way as the game, in a fresh worker every time. */
async function measure(trial: Trial): Promise<{ took: number; answer: Answer }> {
  const question = questionFor(trial, data, level);
  const start = performance.now();
  const answer = await new Promise<Answer>((resolve, reject) => {
    ask(question, {
      onConsidered() {},
      onAnswer: resolve,
      onFailure: () => reject(new Error(`The demon broke down on "${trial.name}".`)),
    });
  });
  return { took: performance.now() - start, answer };
}

function Measure() {
  const [name, setName] = useState('');
  const [results, setResults] = useState<readonly Result[]>([]);
  const [doing, setDoing] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [copied, setCopied] = useState<'no' | 'yes' | 'by hand'>('no');
  const [disturbed, setDisturbed] = useState(false);
  const running = useRef(false);
  const text = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    // Phones slow a page down, or stop it, while nobody sees it.
    const look = () => { if (document.hidden && running.current) setDisturbed(true); };
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, []);

  const start = async () => {
    if (running.current) return;
    running.current = true;
    setResults([]);
    setProblem(null);
    setDisturbed(false);
    // Not every browser can keep the screen on.
    const awake = await navigator.wakeLock?.request('screen').catch(() => null);
    try {
      for (const [i, trial] of TRIALS.entries()) {
        const took: number[] = [];
        let verdict: Answer['verdict'] = 'too big';
        for (let time = 1; time <= trial.times; time++) {
          setDoing(`Part ${i + 1} of ${TRIALS.length}: ${trial.name}, ${time} of ${trial.times}`);
          const { took: ms, answer } = await measure(trial);
          took.push(ms);
          verdict = answer.verdict;
        }
        setResults((now) => [...now, { trial, verdict, took }]);
      }
    } catch (error) {
      setProblem((error as Error).message);
    }
    running.current = false;
    setDoing(null);
    awake?.release().catch(() => {});
  };

  const words = useMemo(
    () => report({ name, browser: navigator.userAgent, cores: navigator.hardwareConcurrency }, results, disturbed, problem),
    [name, results, disturbed, problem],
  );
  // What was copied is out of date as soon as the text changes.
  useEffect(() => setCopied('no'), [words]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(words);
      setCopied('yes');
    } catch {
      text.current?.select();
      setCopied('by hand');
    }
  };

  return (
    <main class="measure">
      <h1>How fast does the demon read?</h1>
      <div class="page">
        <p>
          This measures how long the game’s search takes on your device. Leave the page open and the screen on until it
          is done. That can take a few minutes on a phone. Nothing is sent anywhere: at the end you copy the numbers
          yourself.
        </p>
        <p>
          <label>Which phone is it?{' '}
            <input type="text" value={name} placeholder="for example Galaxy A15" autocomplete="off" 
              onInput={({ currentTarget }) => setName(currentTarget.value)}
            />
          </label>
        </p>
        <button id="start" type="button" aria-disabled={doing !== null} onClick={start}>
          {results.length > 0 && doing === null ? 'Measure again' : 'Start measuring'}
        </button>
        <p role="status">{doing ?? (problem !== null ? `It stopped early. ${problem}` : results.length === 0 ? ''
            : disturbed ? 'Done, but the page was out of sight for a while. Please measure again.' : 'Done.')}</p>
        {(results.length > 0 || problem !== null) && (
          <>
            <label for="report">The numbers so far</label>
            <textarea id="report" ref={text} readOnly rows={16} value={words} />
            <button type="button" onClick={copy}>Copy the numbers</button>
            <p role="status">
              {copied === 'yes' && 'Copied. Paste them into a message.'}
              {copied === 'by hand' && 'Your browser didn’t allow that. The text is selected, so copy it by hand.'}
            </p>
          </>
        )}
      </div>
    </main>
  );
}

render(<Measure />, document.getElementById('measure')!);
