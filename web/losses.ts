/** What the player holds dear, and how much of it is lost. */
import type { Situation, Village } from '../engine/index.ts';

export interface Loss {
  readonly kind: 'death' | 'sheep' | 'roof' | 'crown';
  readonly text: string;
  readonly harm: number;
}

/** Everything that counts as harm in this village, whether or not it has happened. */
export function heldDear(v: Village): Loss[] {
  const roofs = v.placeIds.filter((_, p) => v.roofs[p]);
  return [
    { kind: 'death' as const, text: 'Each person who dies', harm: v.personIds.length > 0 ? v.harm.death : 0 },
    { kind: 'sheep' as const, text: 'Each person left as a sheep', harm: v.personIds.length > 0 ? v.harm.sheep : 0 },
    { kind: 'roof' as const, text: `Each roof that burns: ${roofs.join(', ')}`, harm: roofs.length > 0 ? v.harm.roof : 0 },
    {
      kind: 'crown' as const, text: `The crown neither on the altar nor worn by the ${v.personIds[v.owner ?? 0]}`,
      harm: v.owner !== null ? v.harm.crownLost : 0,
    },
  ].filter(({ harm }) => harm > 0);
}

/**
 * What has been lost in this situation. At the end of the pact it adds up to the harm the engine
 * counts. Before that, the crown can still be brought.
 */
export function losses(v: Village, { people, places, crown }: Situation): Loss[] {
  const lost: Loss[] = [];
  for (const [who, { is }] of Object.entries(people)) {
    if (is === 'dead') lost.push({ kind: 'death', text: `the ${who} is dead`, harm: v.harm.death });
    if (is === 'sheep') lost.push({ kind: 'sheep', text: `the ${who} is a sheep`, harm: v.harm.sheep });
  }
  v.placeIds.forEach((place, p) => {
    if (v.roofs[p] && places[place] !== 'untouched') lost.push({ kind: 'roof', text: `the ${place} has burned`, harm: v.harm.roof });
  });
  if (crown && crown.is !== 'worn' && !(crown.is === 'lying' && crown.at === v.placeIds[v.chapel])) {
    lost.push({ kind: 'crown', text: 'the crown is lost', harm: v.harm.crownLost });
  }
  return lost.filter(({ harm }) => harm > 0);
}
