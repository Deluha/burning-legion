/** Splits a story into the moments the picture plays. Nothing here knows about the screen. */
import type { Situation, Story, VillageEvent } from '../engine/index.ts';

/** One beat of the performance: a few events that happen together, and the village after them. */
export interface Moment {
  readonly hour: number;
  /** The events of this beat, as their numbers in the story. */
  readonly events: readonly number[];
  readonly now: Situation;
  /** Whether nothing more happens in this hour. */
  readonly last: boolean;
  /** Where each person who has died by now fell. */
  readonly graves: Readonly<Record<string, string>>;
}

/** The start, and then every hour in the order in which it happened. An hour has at least one beat. */
export function listMoments({ events, situations }: Story): Moment[] {
  let now = situations[0]!;
  let graves: Readonly<Record<string, string>> = {};
  const moments: Moment[] = [{ hour: 0, events: [], now, last: true, graves }];
  for (let hour = 1; hour < situations.length; hour++) {
    const beats: { actor: string; events: number[] }[] = [];
    events.forEach((event, n) => {
      if (event.hour !== hour) return;
      const actor = whoActs(event);
      const beat = beats.at(-1);
      // A fire that burns out isn't worth a beat of its own, unless nothing came before it.
      if (beat && (beat.actor === actor || event.kind === 'burns out')) beat.events.push(n);
      else beats.push({ actor, events: [n] });
    });
    if (beats.length === 0) beats.push({ actor: '', events: [] });
    beats.forEach((beat, i) => {
      for (const n of beat.events) {
        const event = events[n]!;
        now = after(now, event);
        if (event.kind === 'dies' && event.subject in now.people) graves = { ...graves, [event.subject]: event.place };
      }
      moments.push({ hour, events: beat.events, now, last: i === beats.length - 1, graves });
    });
  }
  return moments;
}

/** The last moment of an hour, as its number in the list. */
export function endOfHour(moments: readonly Moment[], hour: number): number {
  return moments.findIndex((moment) => moment.hour === hour && moment.last);
}

function whoActs({ subject, kind, by, demon }: VillageEvent): string {
  if (by === 'demon') return `demon ${demon ?? 0}`;
  if (subject === 'wolf' || by === 'wolf') return 'wolf';
  if (kind === 'catches fire') return 'fire';
  if (subject === 'bell') return 'bell';
  return kind === 'is crowned' ? 'crown' : 'people';
}

/** The village once this has happened as well. Ends every hour where the engine does. */
function after(now: Situation, { subject, kind, place, demon }: VillageEvent): Situation {
  const person = (is: Situation['people'][string]): Situation => ({ ...now, people: { ...now.people, [subject]: is } });
  const burn = (state: 'burning' | 'burnt'): Situation => ({ ...now, places: { ...now.places, [place]: state } });
  switch (kind) {
    case 'walks':
    case 'flees':
      if (subject === 'demon') return { ...now, demons: now.demons.map((at, d) => (d === demon ? place : at)) };
      if (subject === 'wolf') return { ...now, wolf: { is: 'wolf', at: place } };
      return person({ is: 'human', at: place });
    case 'dies':
      return subject === 'wolf' ? { ...now, wolf: { is: 'dead' } } : person({ is: 'dead' });
    case 'becomes a sheep':
      return subject === 'wolf' ? { ...now, wolf: { is: 'sheep' } } : person({ is: 'sheep', at: place });
    case 'takes crown':
      return { ...now, crown: { is: 'carried', demon: demon ?? 0 } };
    case 'sets crown down':
      return { ...now, crown: { is: 'lying', at: place } };
    case 'is crowned':
      return { ...now, crown: { is: 'worn' } };
    case 'catches fire':
      return burn('burning');
    case 'is put out':
    case 'burns out':
      return burn('burnt');
    case 'tolls':
      return { ...now, tolled: true };
    case 'stays silent':
      return now;
  }
}
