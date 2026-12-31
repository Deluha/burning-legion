/** Hands a contract to the demon, which reads it in a worker of its own. */
import type { Answer, Question } from './answer.ts';

/** What the worker sends: how far it has got, and at last the answer. */
export type News = { readonly considered: number } | { readonly answer: Answer };

export interface Listener {
  onConsidered(considered: number): void;
  onAnswer(answer: Answer): void;
  onFailure(): void;
}

/** Returns a function that stops the demon. After that, or after an answer, nothing more is heard. */
export function ask(question: Question, listener: Listener): () => void {
  const worker = new Worker(new URL('./demon.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }: MessageEvent<News>) => {
    if ('considered' in data) return listener.onConsidered(data.considered);
    worker.terminate();
    listener.onAnswer(data.answer);
  };
  worker.onerror = () => {
    worker.terminate();
    listener.onFailure();
  };
  worker.postMessage(question);
  return () => {
    // A message already on its way would otherwise still arrive.
    worker.onmessage = null;
    worker.onerror = null;
    worker.terminate();
  };
}
