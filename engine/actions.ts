import { BURNING, DEAD, UNTOUCHED, WHOLE, type Village } from './village.ts';

/** What one demon does in one hour. */
export type Action =
  | { readonly do: 'take' }
  | { readonly do: 'set down' }
  | { readonly do: 'light' }
  | { readonly do: 'douse' }
  | { readonly do: 'slay'; readonly who: string }
  | { readonly do: 'turn'; readonly who: string }
  | { readonly do: 'walk'; readonly to: string }
  | { readonly do: 'wait' };

/** What every demon does, hour by hour: `plan[hour - 1][demon]`. */
export type Plan = readonly (readonly Action[])[];

/**
 * Inside the search an action is one small number: its kind, then its target. Their order
 * settles ties between plans that do equal harm in equally many actions, so changing it changes
 * plans and needs a new rules version. Waiting comes last, so a demon never dawdles.
 */
export const TAKE = 0;
export const SET_DOWN = 1;
export const LIGHT = 2;
export const DOUSE = 3;
export const SLAY = 4;
export const TURN = 5;
export const WALK = 6;
export const WAIT = 7;

const TARGET_BITS = 5;
export const ACTION_BITS = TARGET_BITS + 3;
/** The wolf's number where a person's is expected. Always more than any person's. */
export const WOLF = (1 << TARGET_BITS) - 1;

export function actionCode(kind: number, target = 0): number {
  return (kind << TARGET_BITS) | target;
}

export const WAIT_CODE = actionCode(WAIT);

export function actionKind(code: number): number {
  return code >> TARGET_BITS;
}

export function actionTarget(code: number): number {
  return code & WOLF;
}

/** Writes everything this demon can do into `out`, lowest code first, and returns how many. */
export function listActions(v: Village, s: Int32Array, demon: number, out: Int32Array): number {
  let n = 0;
  const here = s[v.demonCell + demon]!;
  const fire = s[v.fireCell + here]!;
  if (v.powers.carry && v.owner !== null) {
    const crown = s[v.crownCell]!;
    if (crown === here && !(v.thorns[here]! && fire === UNTOUCHED)) out[n++] = actionCode(TAKE);
    if (crown === v.crownHeld + demon) out[n++] = actionCode(SET_DOWN);
  }
  if (v.powers.light && v.burns[here]! && fire === UNTOUCHED) out[n++] = actionCode(LIGHT);
  if (v.powers.douse && fire === BURNING) out[n++] = actionCode(DOUSE);
  const people = v.personIds.length;
  const wolfHere = s[v.wolfFormCell] === WHOLE && s[v.wolfAtCell] === here;
  if (v.powers.slay) {
    for (let i = 0; i < people; i++) {
      if (s[v.formCell + 2 * i] !== DEAD && s[v.atCell + 2 * i] === here) {
        out[n++] = actionCode(SLAY, i);
      }
    }
    if (wolfHere) out[n++] = actionCode(SLAY, WOLF);
  }
  if (v.powers.turn) {
    for (let i = 0; i < people; i++) {
      if (s[v.formCell + 2 * i] === WHOLE && s[v.atCell + 2 * i] === here) {
        out[n++] = actionCode(TURN, i);
      }
    }
    if (wolfHere) out[n++] = actionCode(TURN, WOLF);
  }
  for (const to of v.links[here]!) out[n++] = actionCode(WALK, to);
  out[n++] = WAIT_CODE;
  return n;
}

/** The most actions one demon can ever have to choose from. */
export function mostActions(v: Village): number {
  return 4 + 2 * (v.personIds.length + 1) + v.placeIds.length + 1;
}

export function describeAction(v: Village, code: number): Action {
  const target = actionTarget(code);
  const who = target === WOLF ? 'wolf' : v.personIds[target]!;
  switch (actionKind(code)) {
    case TAKE:
      return { do: 'take' };
    case SET_DOWN:
      return { do: 'set down' };
    case LIGHT:
      return { do: 'light' };
    case DOUSE:
      return { do: 'douse' };
    case SLAY:
      return { do: 'slay', who };
    case TURN:
      return { do: 'turn', who };
    case WALK:
      return { do: 'walk', to: v.placeIds[target]! };
    default:
      return { do: 'wait' };
  }
}

/** The code for an action, or -1 if it names nothing in this village. */
export function encodeAction(v: Village, action: Action): number {
  const living = (kind: number, who: string): number => {
    if (who === 'wolf') return actionCode(kind, WOLF);
    const person = v.personIds.indexOf(who);
    return person < 0 ? -1 : actionCode(kind, person);
  };
  switch (action.do) {
    case 'take':
      return actionCode(TAKE);
    case 'set down':
      return actionCode(SET_DOWN);
    case 'light':
      return actionCode(LIGHT);
    case 'douse':
      return actionCode(DOUSE);
    case 'slay':
      return living(SLAY, action.who);
    case 'turn':
      return living(TURN, action.who);
    case 'walk': {
      const to = v.placeIds.indexOf(action.to);
      return to < 0 ? -1 : actionCode(WALK, to);
    }
    case 'wait':
      return WAIT_CODE;
  }
}
