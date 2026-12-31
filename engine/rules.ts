/**
 * What happens in one hour: first every demon acts, then the village answers in a fixed order.
 *
 * The search and the retelling of a plan both run these functions, so a plan can never be told
 * differently from how it was found. The recorder is only there for the retelling.
 */
import {
  actionKind,
  actionTarget,
  DOUSE,
  LIGHT,
  SET_DOWN,
  SLAY,
  TAKE,
  TURN,
  WALK,
  WOLF,
} from './actions.ts';
import { later, type Recorder } from './events.ts';
import { BURNING, BURNT, DEAD, SHEEP, UNTOUCHED, WHOLE, type Village } from './village.ts';

/** Carries out an action that `listActions` allowed. */
export function act(
  v: Village,
  s: Int32Array,
  demon: number,
  action: number,
  rec?: Recorder,
): void {
  const here = s[v.demonCell + demon]!;
  const place = v.placeIds[here]!;
  const target = actionTarget(action);
  switch (actionKind(action)) {
    case TAKE:
      s[v.crownCell] = v.crownHeld + demon;
      rec?.add({ subject: 'demon', kind: 'takes crown', by: 'demon', demon, place, cause: null });
      break;
    case SET_DOWN:
      s[v.crownCell] = here;
      if (rec) {
        rec.crownSetDown = rec.add({
          subject: 'demon', kind: 'sets crown down', by: 'demon', demon, place, cause: null,
        });
      }
      break;
    case LIGHT:
      s[v.fireCell + here] = BURNING;
      if (rec) {
        rec.fire[here] = rec.add({
          subject: place, kind: 'catches fire', by: 'demon', demon, place, cause: null,
        });
      }
      break;
    case DOUSE:
      s[v.fireCell + here] = BURNT;
      rec?.add({
        subject: place, kind: 'is put out', by: 'demon', demon, place, cause: rec.fire[here]!,
      });
      break;
    case SLAY:
    case TURN: {
      const slain = actionKind(action) === SLAY;
      const form = slain ? DEAD : SHEEP;
      if (target === WOLF) {
        s[v.wolfFormCell] = form;
        // Nothing depends on where a wolf was once it stops being one.
        s[v.wolfAtCell] = 0;
      } else {
        s[v.formCell + 2 * target] = form;
        if (slain) s[v.atCell + 2 * target] = 0;
      }
      if (rec) {
        const event = rec.add({
          subject: target === WOLF ? 'wolf' : v.personIds[target]!,
          kind: slain ? 'dies' : 'becomes a sheep',
          by: 'demon',
          demon,
          place,
          cause: null,
        });
        if (target !== WOLF) rec.lost(target, here, event);
      }
      break;
    }
    case WALK:
      s[v.demonCell + demon] = target;
      rec?.add({
        subject: 'demon', kind: 'walks', by: 'demon', demon,
        place: v.placeIds[target]!, from: place, cause: null,
      });
      break;
  }
}

/**
 * The village's answer to `hour`. `before` is the situation when the hour began, and `s` the
 * situation after every demon has acted, which this changes into the end of the hour.
 */
export function answer(
  v: Village,
  before: Int32Array,
  s: Int32Array,
  hour: number,
  rec?: Recorder,
): void {
  // 1. Fires that were already burning when the hour began, and still are, spread.
  for (const { from, to } of v.spreads) {
    if (before[v.fireCell + from] !== BURNING || s[v.fireCell + from] !== BURNING) continue;
    if (s[v.fireCell + to] !== UNTOUCHED) continue;
    s[v.fireCell + to] = BURNING;
    if (rec) {
      rec.fire[to] = rec.add({
        subject: v.placeIds[to]!, kind: 'catches fire', by: 'fire',
        place: v.placeIds[to]!, from: v.placeIds[from]!, cause: rec.fire[from]!,
      });
    }
  }

  // 2. The wolf flees, kills or prowls.
  if (s[v.wolfFormCell] === WHOLE) wolfActs(v, s, rec);

  // 3. People flee, and those who have heard the bell walk to the chapel.
  const chapelStands = s[v.fireCell + v.chapel] === UNTOUCHED;
  const called = s[v.tolledCell] === 1 && chapelStands;
  for (let i = 0; i < v.personIds.length; i++) {
    const form = s[v.formCell + 2 * i]!;
    if (form === DEAD) continue;
    const at = s[v.atCell + 2 * i]!;
    if (s[v.fireCell + at] === BURNING) {
      if (form === SHEEP) {
        s[v.formCell + 2 * i] = DEAD;
        s[v.atCell + 2 * i] = 0;
        if (rec) {
          rec.lost(i, at, rec.add({
            subject: v.personIds[i]!, kind: 'dies', by: 'fire',
            place: v.placeIds[at]!, cause: rec.fire[at]!,
          }));
        }
      } else {
        s[v.atCell + 2 * i] = v.square;
        if (rec) {
          rec.moved[i] = rec.add({
            subject: v.personIds[i]!, kind: 'flees', by: 'fire',
            place: v.placeIds[v.square]!, from: v.placeIds[at]!, cause: rec.fire[at]!,
          });
          rec.lost(i, at, rec.moved[i]!);
        }
      }
    } else if (form === WHOLE && called && at !== v.chapel) {
      const to = v.toward[at]![v.chapel]!;
      s[v.atCell + 2 * i] = to;
      if (rec) {
        rec.moved[i] = rec.add({
          subject: v.personIds[i]!, kind: 'walks', by: 'bell',
          place: v.placeIds[to]!, from: v.placeIds[at]!, cause: rec.tolled,
        });
      }
    }
  }

  // 4. Fires that were already burning when the hour began go out.
  for (let p = 0; p < v.placeIds.length; p++) {
    if (before[v.fireCell + p] !== BURNING || s[v.fireCell + p] !== BURNING) continue;
    s[v.fireCell + p] = BURNT;
    rec?.add({
      subject: v.placeIds[p]!, kind: 'burns out', by: 'fire',
      place: v.placeIds[p]!, cause: rec.fire[p]!,
    });
  }

  // 5. The bell tolls, if its ringer is there to ring it.
  if (v.bell !== null && hour === v.bell.hour) {
    const { at, ringer } = v.bell;
    const human = s[v.formCell + 2 * ringer] === WHOLE;
    const present = s[v.atCell + 2 * ringer] === at;
    const place = v.placeIds[at]!;
    if (human && present && s[v.fireCell + at] === UNTOUCHED) {
      s[v.tolledCell] = 1;
      if (rec) {
        rec.tolled = rec.add({ subject: 'bell', kind: 'tolls', by: 'habit', place, cause: null });
      }
    } else if (rec) {
      const cause = human && present ? rec.fire[at]! : rec.ringerLost;
      rec.add({ subject: 'bell', kind: 'stays silent', by: 'habit', place, cause });
    }
  }

  // 6. The crown's owner puts it on, if it lies in the chapel and so do they.
  if (
    v.owner !== null &&
    s[v.crownCell] === v.chapel &&
    s[v.formCell + 2 * v.owner] === WHOLE &&
    s[v.atCell + 2 * v.owner] === v.chapel &&
    s[v.fireCell + v.chapel] === UNTOUCHED
  ) {
    s[v.crownCell] = v.crownWorn;
    rec?.add({
      subject: v.personIds[v.owner]!, kind: 'is crowned', by: 'habit',
      place: v.placeIds[v.chapel]!, cause: later(rec.crownSetDown, rec.moved[v.owner]!),
    });
  }
}

function wolfActs(v: Village, s: Int32Array, rec?: Recorder): void {
  const at = s[v.wolfAtCell]!;
  if (at === v.den) {
    if (s[v.fireCell + at] !== BURNING) return;
    s[v.wolfAtCell] = v.square;
    if (rec) {
      rec.wolfMoved = rec.add({
        subject: 'wolf', kind: 'flees', by: 'fire',
        place: v.placeIds[v.square]!, from: v.placeIds[at]!, cause: rec.fire[at]!,
      });
    }
    return;
  }

  let nearest = -1;
  for (let i = 0; i < v.personIds.length; i++) {
    if (s[v.formCell + 2 * i] === DEAD) continue;
    const place = s[v.atCell + 2 * i]!;
    if (place === at) {
      s[v.formCell + 2 * i] = DEAD;
      s[v.atCell + 2 * i] = 0;
      if (rec) {
        rec.lost(i, at, rec.add({
          subject: v.personIds[i]!, kind: 'dies', by: 'wolf',
          place: v.placeIds[at]!, cause: rec.wolfMoved,
        }));
      }
      return;
    }
    if (nearest < 0) nearest = place;
  }

  // Nobody here, so it goes one step towards the first living person, wherever they are. In the
  // test level every way leads through the square.
  const goal = nearest < 0 ? v.square : nearest;
  if (at === goal) return;
  const to = v.toward[at]![goal]!;
  s[v.wolfAtCell] = to;
  if (rec) {
    rec.wolfMoved = rec.add({
      subject: 'wolf', kind: 'walks', by: 'wolf',
      place: v.placeIds[to]!, from: v.placeIds[at]!, cause: rec.wolfMoved,
    });
  }
}

/** How much harm has been done by the end of the pact. */
export function harmDone(v: Village, s: Int32Array): number {
  let harm = 0;
  for (let i = 0; i < v.personIds.length; i++) {
    const form = s[v.formCell + 2 * i];
    if (form === DEAD) harm += v.harm.death;
    else if (form === SHEEP) harm += v.harm.sheep;
  }
  for (let p = 0; p < v.placeIds.length; p++) {
    if (v.roofs[p]! && s[v.fireCell + p] !== UNTOUCHED) harm += v.harm.roof;
  }
  if (v.owner !== null) {
    const crown = s[v.crownCell];
    if (crown !== v.chapel && crown !== v.crownWorn) harm += v.harm.crownLost;
  }
  return harm;
}
