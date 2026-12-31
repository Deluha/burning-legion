/** Reads contracts in the background, so that the page never freezes. */
import { answer, type Question } from './answer.ts';
import type { News } from './demon.ts';

const send = (news: News): void => self.postMessage(news);

self.onmessage = ({ data }: MessageEvent<Question>) => {
  send({ answer: answer(data, (considered) => send({ considered })) });
};
