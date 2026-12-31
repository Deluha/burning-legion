/**
 * What each clause means. How clauses are worded and what they cost comes with step 1.2.
 */
import {
  BURNING,
  BURNT,
  DEAD,
  SHEEP,
  UNTOUCHED,
  WHOLE,
  type Village,
} from './village.ts';

/** "When the pact ends", or "when the bell tolls", which promises nothing if it never does. */
export type Moment = 'pact ends' | 'bell tolls';

export type Clause =
  /** The crown shall lie upon the altar. */
  | { readonly kind: 'crown on altar'; readonly when: Moment }
  /** The king shall wear the crown. */
  | { readonly kind: 'crown worn'; readonly when: Moment }
  /** Somebody, everyone, or at least a certain number shall kneel in the chapel. */
  | { readonly kind: 'kneel'; readonly who: string | number; readonly when: Moment }
  /** A person, the wolf, "no one" or "nothing living" shall (not) die or change. */
  | { readonly kind: 'spare'; readonly who: string; readonly from: 'die' | 'change' }
  /** A place, "nothing" or "no roof" shall (not) burn. */
  | { readonly kind: 'no fire'; readonly where: string }
  /** The bell shall toll. */
  | { readonly kind: 'bell tolls' }
  /** The wolf shall not leave its den. */
  | { readonly kind: 'wolf stays' }
  /** The demon shall not enter a place. */
  | { readonly kind: 'keep out'; readonly where: string };

export class ClauseError extends Error {
  override readonly name = 'ClauseError';
}

interface Demand {
  readonly kind: 'crown on altar' | 'crown worn' | 'kneel';
  /** Who has to kneel, as one bit for each person, or null if it only counts heads. */
  readonly people: number | null;
  /** How many have to kneel, or null for everyone who is human. */
  readonly count: number | null;
}

/** A whole contract, merged into a form that is quick to check. Sets are one bit per member. */
export interface Terms {
  /** People who mustn't die while they are human. */
  readonly noDeath: number;
  readonly noSheepDeath: boolean;
  readonly noWolfDeath: boolean;
  readonly noChange: number;
  readonly noWolfChange: boolean;
  readonly wolfStays: boolean;
  /** Places that mustn't catch fire. */
  readonly noFire: number;
  /** Places the demon mustn't enter. */
  readonly keepOut: number;
  readonly mustToll: boolean;
  readonly atToll: readonly Demand[];
  readonly atEnd: readonly Demand[];
}

export function compileContract(v: Village, contract: readonly Clause[]): Terms {
  const fail = (message: string): never => {
    throw new ClauseError(message);
  };
  const person = (who: string): number => {
    const i = v.personIds.indexOf(who);
    return i < 0 ? fail(`there is nobody called "${who}" in this village`) : 1 << i;
  };
  const place = (where: string): number => {
    const i = v.placeIds.indexOf(where);
    return i < 0 ? fail(`there is no place called "${where}" in this village`) : 1 << i;
  };
  const wolf = (): true => (v.den === null ? fail('there is no wolf in this village') : true);
  const everybody = (1 << v.personIds.length) - 1;
  const everywhere = (1 << v.placeIds.length) - 1;
  const roofs = v.roofs.reduce((set, roof, i) => (roof ? set | (1 << i) : set), 0);

  let noDeath = 0;
  let noSheepDeath = false;
  let noWolfDeath = false;
  let noChange = 0;
  let noWolfChange = false;
  let wolfStays = false;
  let noFire = 0;
  let keepOut = 0;
  let mustToll = false;
  const atToll: Demand[] = [];
  const atEnd: Demand[] = [];

  for (const clause of contract) {
    switch (clause.kind) {
      case 'crown on altar':
      case 'crown worn':
        if (v.owner === null) fail('there is no crown in this village');
        moment(clause.when).push({ kind: clause.kind, people: null, count: null });
        break;
      case 'kneel':
        moment(clause.when).push(kneelers(clause.who));
        break;
      case 'spare': {
        const { who, from } = clause;
        const living = who === 'nothing living';
        const people = living || who === 'no one' ? everybody : who === 'wolf' ? 0 : person(who);
        const theWolf = who === 'wolf' ? wolf() : living;
        if (from === 'die') {
          noDeath |= people;
          noSheepDeath ||= living;
          noWolfDeath ||= theWolf;
        } else {
          noChange |= people;
          noWolfChange ||= theWolf;
        }
        break;
      }
      case 'no fire':
        noFire |=
          clause.where === 'nothing' ? everywhere
          : clause.where === 'no roof' ? roofs
          : place(clause.where);
        break;
      case 'bell tolls':
        if (v.bell === null) fail('there is no bell in this village');
        mustToll = true;
        break;
      case 'wolf stays':
        wolfStays = wolf();
        break;
      case 'keep out':
        keepOut |= place(clause.where);
        break;
      default:
        fail(`there is no clause of the kind "${(clause as { kind: string }).kind}"`);
    }
  }
  return {
    noDeath, noSheepDeath, noWolfDeath, noChange, noWolfChange, wolfStays,
    noFire, keepOut, mustToll, atToll, atEnd,
  };

  function moment(when: Moment): Demand[] {
    if (when === 'pact ends') return atEnd;
    if (when !== 'bell tolls') fail(`there is no moment called "${String(when)}"`);
    if (v.bell === null) fail('there is no bell in this village');
    return atToll;
  }

  function kneelers(who: string | number): Demand {
    if (who === 'everyone') return { kind: 'kneel', people: null, count: null };
    if (typeof who === 'string') return { kind: 'kneel', people: person(who), count: null };
    if (!Number.isInteger(who) || who < 1) fail(`${who} people can't kneel`);
    return { kind: 'kneel', people: null, count: who };
  }
}

/** Whether the hour that led from `before` to `after` broke any clause judged every hour. */
export function hourBreaks(
  v: Village,
  terms: Terms,
  before: Int32Array,
  after: Int32Array,
): boolean {
  for (let i = 0; i < v.personIds.length; i++) {
    const was = before[v.formCell + 2 * i];
    const is = after[v.formCell + 2 * i];
    if (was === is) continue;
    if (is === DEAD) {
      if (was === WHOLE ? (terms.noDeath >> i) & 1 : terms.noSheepDeath) return true;
    } else if ((terms.noChange >> i) & 1) {
      return true;
    }
  }

  const wolfWas = before[v.wolfFormCell];
  const wolfIs = after[v.wolfFormCell];
  if (wolfWas !== wolfIs) {
    if (wolfIs === DEAD && terms.noWolfDeath) return true;
    if (wolfIs === SHEEP && terms.noWolfChange) return true;
  }
  if (terms.wolfStays && wolfIs === WHOLE && after[v.wolfAtCell] !== v.den) return true;

  if (terms.noFire !== 0) {
    for (let p = 0; p < v.placeIds.length; p++) {
      if (((terms.noFire >> p) & 1) === 0) continue;
      if (before[v.fireCell + p] !== UNTOUCHED) continue;
      const fire = after[v.fireCell + p];
      if (fire === BURNING || fire === BURNT) return true;
    }
  }

  if (terms.keepOut !== 0) {
    for (let d = 0; d < v.demons; d++) {
      const at = after[v.demonCell + d]!;
      if (at !== before[v.demonCell + d] && (terms.keepOut >> at) & 1) return true;
    }
  }

  // Clauses about the bell are judged at the end of the hour in which it tolls.
  if (terms.atToll.length > 0 && before[v.tolledCell] === 0 && after[v.tolledCell] === 1) {
    return !terms.atToll.every((demand) => isMet(v, demand, after));
  }
  return false;
}

/** Whether the situation at the end of the pact breaks any clause judged only then. */
export function endBreaks(v: Village, terms: Terms, end: Int32Array): boolean {
  if (terms.mustToll && end[v.tolledCell] === 0) return true;
  for (const demand of terms.atEnd) if (!isMet(v, demand, end)) return true;
  return false;
}

function isMet(v: Village, demand: Demand, s: Int32Array): boolean {
  if (demand.kind === 'crown on altar') return s[v.crownCell] === v.chapel;
  if (demand.kind === 'crown worn') return s[v.crownCell] === v.crownWorn;

  const chapelStands = s[v.fireCell + v.chapel] === UNTOUCHED;
  let humans = 0;
  let kneeling = 0;
  let kneelers = 0;
  for (let i = 0; i < v.personIds.length; i++) {
    if (s[v.formCell + 2 * i] !== WHOLE) continue;
    humans++;
    if (!chapelStands || s[v.atCell + 2 * i] !== v.chapel) continue;
    kneeling++;
    kneelers |= 1 << i;
  }
  if (demand.people !== null) return (kneelers & demand.people) === demand.people;
  return demand.count === null ? kneeling === humans : kneeling >= demand.count;
}
