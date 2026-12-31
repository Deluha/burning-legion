/** What the player holds dear, and how much of it is lost. */
import type { Situation, Village } from '../engine/index.ts';

export interface Loss {
  readonly text: string;
  readonly harm: number;
}

/** Everything that counts as harm in this village, whether or not it has happened. */
export function heldDear(v: Village): Loss[] {
  const roofs = v.placeIds.filter((_, p) => v.roofs[p]);
  return [
    { text: 'Each person who dies', harm: v.personIds.length > 0 ? v.harm.death : 0 },
    { text: 'Each person left as a sheep', harm: v.personIds.length > 0 ? v.harm.sheep : 0 },
    { text: `Each roof that burns: ${roofs.join(', ')}`, harm: roofs.length > 0 ? v.harm.roof : 0 },
    {
      text: `The crown neither on the altar nor worn by the ${v.personIds[v.owner ?? 0]}`,
      harm: v.owner !== null ? v.harm.crownLost : 0,
    },
  ].filter(({ harm }) => harm > 0);
}

/** What has been lost by the end of the pact. Adds up to the harm the engine counts. */
export function losses(v: Village, { people, places, crown }: Situation): Loss[] {
  const lost: Loss[] = [];
  for (const [who, { is }] of Object.entries(people)) {
    if (is === 'dead') lost.push({ text: `the ${who} is dead`, harm: v.harm.death });
    if (is === 'sheep') lost.push({ text: `the ${who} is a sheep`, harm: v.harm.sheep });
  }
  v.placeIds.forEach((place, p) => {
    if (v.roofs[p] && places[place] !== 'untouched') lost.push({ text: `the ${place} has burned`, harm: v.harm.roof });
  });
  if (crown && crown.is !== 'worn' && !(crown.is === 'lying' && crown.at === v.placeIds[v.chapel])) {
    lost.push({ text: 'the crown is lost', harm: v.harm.crownLost });
  }
  return lost.filter(({ harm }) => harm > 0);
}
