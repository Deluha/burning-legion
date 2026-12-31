import type { Village } from './village.ts';

export type EventKind =
  /** Someone goes from one place to another. */
  | 'walks'
  /** A person or the wolf runs from a fire. */
  | 'flees'
  | 'takes crown'
  | 'sets crown down'
  /** The crown's owner puts it on. */
  | 'is crowned'
  /** A place starts burning. */
  | 'catches fire'
  /** A fire is put out by a demon. */
  | 'is put out'
  /** A fire ends by itself. */
  | 'burns out'
  | 'dies'
  | 'becomes a sheep'
  | 'tolls'
  /** The bell's hour came and it didn't toll. */
  | 'stays silent';

/** Who or what did it. "habit" is what the village does on any ordinary day. */
export type Agent = 'demon' | 'wolf' | 'fire' | 'bell' | 'habit';

export interface VillageEvent {
  readonly hour: number;
  /** Who or what it happened to: a person, a place, "demon", "wolf" or "bell". */
  readonly subject: string;
  readonly kind: EventKind;
  readonly by: Agent;
  /** Which demon, counted from 0, if one did it. */
  readonly demon?: number;
  /** Where it happened. For a move, where it ended. */
  readonly place: string;
  /** For a move, where it started. For a fire that spread, the place it came from. */
  readonly from?: string;
  /**
   * The earlier event without which this one wouldn't have happened, as its number in the
   * list. Null if a demon simply chose to do it, or if it happens on any ordinary day.
   */
  readonly cause: number | null;
}

/** Collects events while a plan is carried out, and remembers what each cause was. */
export class Recorder {
  readonly events: VillageEvent[] = [];
  hour = 0;
  /** Number of the event that last lit each place. */
  readonly fire: (number | null)[];
  /** Number of the event that last moved each person. */
  readonly moved: (number | null)[];
  /** Number of the first event that left the bell without its ringer. */
  ringerLost: number | null = null;
  wolfMoved: number | null = null;
  crownSetDown: number | null = null;
  tolled: number | null = null;
  private readonly bell: Village['bell'];

  constructor(v: Village) {
    this.fire = v.placeIds.map(() => null);
    this.moved = v.personIds.map(() => null);
    this.bell = v.bell;
  }

  add(event: Omit<VillageEvent, 'hour'>): number {
    return this.events.push({ hour: this.hour, ...event }) - 1;
  }

  /** Someone at `place` died, changed or fled, so they can no longer do their work there. */
  lost(person: number, place: number, event: number): void {
    if (person === this.bell?.ringer && place === this.bell.at) this.ringerLost ??= event;
  }
}

/** Whichever of two events came last. */
export function later(a: number | null, b: number | null): number | null {
  if (a === null) return b;
  if (b === null) return a;
  return Math.max(a, b);
}
