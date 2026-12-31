/**
 * A village as written in a level file, and the numbered form the search works on.
 *
 * A situation (everything that can differ between two moments of the same village) is a flat
 * list of small integers called cells. `Village` records which cell means what.
 */

export type Power = 'carry' | 'light' | 'douse' | 'slay' | 'turn';

const POWERS: readonly Power[] = ['carry', 'light', 'douse', 'slay', 'turn'];

export interface PlaceData {
  readonly id: string;
  readonly links: readonly string[];
  /** Can catch fire. The square never can, because that is where people flee to. */
  readonly burns?: boolean;
  /** Has a roof, so "no roof shall burn" covers it and its loss counts as harm. */
  readonly roof?: boolean;
  /** Whatever lies here can't be picked up until the place is burning or burnt. */
  readonly thorns?: boolean;
}

export interface VillageData {
  /** How long the pact lasts. Hours are numbered from 1. */
  readonly hours: number;
  readonly places: readonly PlaceData[];
  /** Where people and the wolf flee to. */
  readonly square: string;
  /** Where the bell calls people, where they kneel, and where the altar is. */
  readonly chapel: string;
  /** In the order in which the wolf prefers them. */
  readonly people: readonly { readonly id: string; readonly at: string }[];
  /** A fire that has burned since the previous hour spreads along these, in this order. */
  readonly fireSpreads?: readonly { readonly from: string; readonly to: string }[];
  readonly wolf?: { readonly den: string };
  readonly crown?: { readonly at: string; readonly owner: string };
  readonly bell?: { readonly at: string; readonly ringer: string; readonly hour: number };
  readonly demons: {
    readonly count: number;
    readonly at: string;
    /** Every demon can also walk and wait. */
    readonly powers: readonly Power[];
  };
  readonly harm: {
    readonly death: number;
    readonly sheep: number;
    readonly roof: number;
    readonly crownLost: number;
  };
}

/** What a person or the wolf is. The dead have no place, so that identical endings merge. */
export const WHOLE = 0;
export const SHEEP = 1;
export const DEAD = 2;

export const UNTOUCHED = 0;
export const BURNING = 1;
export const BURNT = 2;

/** Names that mean something in contracts and events, so no person or place may use them. */
const RESERVED = [
  'demon', 'wolf', 'crown', 'bell', 'everyone', 'no one', 'nothing', 'nothing living', 'no roof',
];

/** Names appear in sentences, so they are lower-case words or numbers that can't be mistaken for others. */
const NAME = /^[a-z0-9]+([ '-][a-z0-9]+)*$/;

const HARMS = ['death', 'sheep', 'roof', 'crownLost'] as const;

const MAX_PLACES = 30;
const MAX_PEOPLE = 30;
const MAX_DEMONS = 3;
const MAX_HOURS = 48;
const MAX_HARM = 1000;

export interface Village {
  readonly hours: number;
  readonly placeIds: readonly string[];
  readonly personIds: readonly string[];
  readonly links: readonly (readonly number[])[];
  /** `toward[a][b]` is the next step on the shortest way from a to b. */
  readonly toward: readonly (readonly number[])[];
  readonly burns: readonly boolean[];
  readonly roofs: readonly boolean[];
  readonly thorns: readonly boolean[];
  readonly square: number;
  readonly chapel: number;
  readonly spreads: readonly { readonly from: number; readonly to: number }[];
  readonly den: number | null;
  readonly owner: number | null;
  readonly bell: { readonly at: number; readonly ringer: number; readonly hour: number } | null;
  readonly demons: number;
  readonly powers: Readonly<Record<Power, boolean>>;
  readonly harm: VillageData['harm'];

  /** Cell of the first demon's place; the other demons follow. */
  readonly demonCell: number;
  /** Cell of the first place's fire; the other places follow. */
  readonly fireCell: number;
  /** Cells of the first person's form and place. Each person takes two cells. */
  readonly formCell: number;
  readonly atCell: number;
  readonly wolfFormCell: number;
  readonly wolfAtCell: number;
  /** A place where the crown lies, or `crownWorn`, or `crownHeld` plus a demon's number. */
  readonly crownCell: number;
  readonly crownWorn: number;
  readonly crownHeld: number;
  readonly tolledCell: number;
  /** How many bits each cell needs. */
  readonly widths: readonly number[];
  readonly start: Int32Array;
}

export class VillageError extends Error {
  override readonly name = 'VillageError';
}

function check(condition: boolean, message: string): asserts condition {
  if (!condition) throw new VillageError(message);
}

function wholeNumber(value: number, low: number, high: number, what: string): void {
  check(
    Number.isInteger(value) && value >= low && value <= high,
    `${what} must be a whole number from ${low} to ${high}, not ${value}`,
  );
}

function bitsFor(values: number): number {
  let bits = 1;
  while (1 << bits < values) bits++;
  return bits;
}

/** Numbers everything in a village, and refuses one that doesn't make sense. */
export function compileVillage(data: VillageData): Village {
  const placeIds = data.places.map((place) => place.id);
  const personIds = data.people.map((person) => person.id);
  wholeNumber(placeIds.length, 1, MAX_PLACES, 'the number of places');
  wholeNumber(personIds.length, 0, MAX_PEOPLE, 'the number of people');
  const names = [...placeIds, ...personIds];
  names.forEach((name, i) => {
    check(
      typeof name === 'string' && NAME.test(name) && !RESERVED.includes(name),
      `"${name}" can't be used as a name`,
    );
    check(names.indexOf(name) === i, `the name "${name}" is used twice`);
  });
  wholeNumber(data.hours, 1, MAX_HOURS, 'the number of hours');
  // An ordinary day has no demon in it.
  wholeNumber(data.demons.count, 0, MAX_DEMONS, 'the number of demons');
  for (const name of HARMS) wholeNumber(data.harm[name], 0, MAX_HARM, `the harm for ${name}`);
  for (const name of Object.keys(data.harm)) {
    check((HARMS as readonly string[]).includes(name), `there is no harm called "${name}"`);
  }
  for (const { id, burns = false, roof = false, thorns = false } of data.places) {
    for (const answer of [burns, roof, thorns]) {
      check(typeof answer === 'boolean', `"${id}" must say true or false, not "${String(answer)}"`);
    }
  }
  for (const power of data.demons.powers) {
    check(POWERS.includes(power), `there is no power called "${power}"`);
  }

  const place = (id: string): number => {
    const index = placeIds.indexOf(id);
    check(index >= 0, `there is no place called "${id}"`);
    return index;
  };
  const person = (id: string): number => {
    const index = personIds.indexOf(id);
    check(index >= 0, `there is nobody called "${id}"`);
    return index;
  };

  const links = data.places.map((from) => from.links.map(place).sort((a, b) => a - b));
  links.forEach((ends, from) => {
    ends.forEach((to, i) => {
      check(to !== from, `"${placeIds[from]}" is linked to itself`);
      check(to !== ends[i - 1], `"${placeIds[from]}" is linked to "${placeIds[to]}" twice`);
      check(
        links[to]!.includes(from),
        `"${placeIds[from]}" is linked to "${placeIds[to]}", but not the other way`,
      );
    });
  });
  const towardEach = placeIds.map((_, target) => stepsToward(target, links));
  const toward = placeIds.map((_, from) =>
    placeIds.map((_, target) => {
      const step = towardEach[target]![from]!;
      check(step >= 0, `there is no way from "${placeIds[from]}" to "${placeIds[target]}"`);
      return step;
    }),
  );

  const square = place(data.square);
  const chapel = place(data.chapel);
  const burns = data.places.map((p) => p.burns ?? false);
  const roofs = data.places.map((p) => p.roof ?? false);
  const thorns = data.places.map((p) => p.thorns ?? false);
  check(!burns[square], 'the square must not be able to burn');
  thorns.forEach((thorny, i) => {
    check(!thorny || burns[i]!, `the thorns in "${placeIds[i]}" can never burn`);
  });
  const spreads = (data.fireSpreads ?? []).map(({ from, to }) => {
    check(burns[place(from)]! && burns[place(to)]!, `fire can't spread from "${from}" to "${to}"`);
    return { from: place(from), to: place(to) };
  });
  spreads.forEach(({ from, to }, i) => {
    const first = spreads.findIndex((other) => other.from === from && other.to === to);
    check(first === i, `fire spreads from "${placeIds[from]}" to "${placeIds[to]}" twice`);
  });
  if (data.bell) wholeNumber(data.bell.hour, 1, data.hours, "the bell's hour");

  // Lay out the cells, and the situation at the start.
  const widths: number[] = [];
  const start: number[] = [];
  const cell = (values: number, first: number): number => {
    widths.push(bitsFor(values));
    return start.push(first) - 1;
  };
  const places = placeIds.length;
  const demonCell = start.length;
  for (let d = 0; d < data.demons.count; d++) cell(places, place(data.demons.at));
  const fireCell = start.length;
  for (let p = 0; p < places; p++) cell(3, UNTOUCHED);
  const formCell = start.length;
  for (const { at } of data.people) {
    cell(3, WHOLE);
    cell(places, place(at));
  }
  // A village without a wolf or a crown is one where the wolf is dead or the crown never moves.
  const wolfFormCell = cell(3, data.wolf ? WHOLE : DEAD);
  const wolfAtCell = cell(places, data.wolf ? place(data.wolf.den) : 0);
  const crownCell = cell(places + 1 + data.demons.count, data.crown ? place(data.crown.at) : 0);
  const tolledCell = cell(2, 0);

  return {
    hours: data.hours,
    placeIds,
    personIds,
    links,
    toward,
    burns,
    roofs,
    thorns,
    square,
    chapel,
    spreads,
    den: data.wolf ? place(data.wolf.den) : null,
    owner: data.crown ? person(data.crown.owner) : null,
    bell: data.bell
      ? { at: place(data.bell.at), ringer: person(data.bell.ringer), hour: data.bell.hour }
      : null,
    demons: data.demons.count,
    powers: {
      carry: data.demons.powers.includes('carry'),
      light: data.demons.powers.includes('light'),
      douse: data.demons.powers.includes('douse'),
      slay: data.demons.powers.includes('slay'),
      turn: data.demons.powers.includes('turn'),
    },
    harm: data.harm,
    demonCell,
    fireCell,
    formCell,
    atCell: formCell + 1,
    wolfFormCell,
    wolfAtCell,
    crownCell,
    crownWorn: places,
    crownHeld: places + 1,
    tolledCell,
    widths,
    start: Int32Array.from(start),
  };
}

/** For every place, the next step on the shortest way to `target`, or -1 if there is no way. */
function stepsToward(target: number, links: readonly (readonly number[])[]): number[] {
  const step = links.map(() => -1);
  step[target] = target;
  const queue = [target];
  for (const near of queue) {
    for (const far of links[near]!) {
      if (step[far]! >= 0) continue;
      step[far] = near;
      queue.push(far);
    }
  }
  return step;
}
