/** Puts events and explanations into plain English, for the book and the command-line tool. */
import type { VillageEvent } from './events.ts';
import type { How } from './kept.ts';

/** One event in plain English, without a capital or a full stop. */
export function describeEvent(event: VillageEvent, demons: number): string {
  const { subject, kind, by, place, from } = event;
  const who = subject === 'demon' && demons > 1 ? `demon ${event.demon! + 1}` : `the ${subject}`;
  const demon = demons > 1 ? `demon ${(event.demon ?? 0) + 1}` : 'the demon';
  switch (kind) {
    case 'walks':
      return `${who} walks from the ${from} to the ${place}`;
    case 'flees':
      return `${who} flees from the ${from} to the ${place}`;
    case 'takes crown':
      return `${who} takes the crown in the ${place}`;
    case 'sets crown down':
      return `${who} sets the crown down in the ${place}`;
    case 'is crowned':
      return `${who} puts on the crown`;
    case 'catches fire':
      return by === 'demon' ? `${demon} sets fire to the ${place}` : `the fire spreads from the ${from} to the ${place}`;
    case 'is put out':
      return `${demon} puts out the fire in the ${place}`;
    case 'burns out':
      return `the fire in the ${place} burns out`;
    case 'dies':
      return by === 'demon' ? `${demon} slays ${who} in the ${place}`
        : by === 'wolf' ? `the wolf kills ${who} in the ${place}`
        : `${who} dies in the fire in the ${place}`;
    case 'becomes a sheep':
      return `${demon} turns ${who} into a sheep in the ${place}`;
    case 'tolls':
      return 'the bell tolls';
    case 'stays silent':
      return 'the bell stays silent';
  }
}

const REASONS: Readonly<Record<How, string>> = {
  obeyed: 'It was obeyed',
  'never came': 'Its moment never came',
  'no longer fits': 'The description no longer fitted',
  'someone else': 'It binds only the demon, and this was not the demon',
  broken: 'It was broken',
};

/** How a clause was kept, in plain English and without a full stop. */
export function describeHow(how: How): string {
  return REASONS[how];
}
