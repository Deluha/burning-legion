/** What the book tells the player about reading contracts and about the village. */
import type { Power, Village } from '../engine/index.ts';

/** The demon may only exploit a reading printed here. */
export const RULES_OF_READING: readonly (readonly [rule: string, example: string])[] = [
  ['A moment that never comes promises nothing.', '“When the bell tolls…” is kept if the bell never tolls. If it does toll, only that moment counts.'],
  ['A title belongs to whoever fits it at that moment.', 'A miller who has been turned into a sheep is no longer the miller.'],
  ['“Everyone” means every living human, so an empty room keeps it.', 'So does a room full of sheep. “Four” is not kept that way.'],
  ['A clause about the demon binds only the demon.', '“The demon shall not enter the mill” says nothing about a fire that spreads there.'],
  ['If no future keeps every clause, the contract binds nothing.', 'Then the demon goes free.'],
];

const DEEDS: Readonly<Record<Power, string>> = {
  carry: 'carry the crown',
  light: 'light a fire',
  douse: 'put one out',
  slay: 'slay',
  turn: 'turn any living creature into a sheep',
};

/** What everyone in this village knows. */
export function villageLore(v: Village): string[] {
  const names = v.placeIds;
  const chapel = names[v.chapel]!;
  const powers = (Object.keys(DEEDS) as Power[]).filter((power) => v.powers[power]);
  const lore = [
    `Paths: ${v.links.flatMap((ends, from) => ends.filter((to) => to > from).map((to) => `${names[from]} to ${names[to]}`)).join(', ')}. A walk along one takes an hour.`,
    `The pact lasts ${v.hours} hours. Each hour the demon does one thing, and then the village answers.`,
    `The demon can ${list(['walk', ...powers.map((power) => DEEDS[power])])}.`,
  ];
  v.thorns.forEach((thorny, p) => {
    if (thorny) lore.push(`Thorns grow in the ${names[p]}. What lies under them can only be taken once the ${names[p]} has been set on fire.`);
  });
  if (v.owner !== null) {
    lore.push(`The altar is in the ${chapel}. If the crown is set down there and the ${v.personIds[v.owner]} is there too, the ${v.personIds[v.owner]} puts it on, unless the ${chapel} has burned. Nobody can take it off again, and the ${v.personIds[v.owner]} still wears it as a sheep or when dead.`);
  }
  lore.push(`People flee from a fire to the ${names[v.square]}. A sheep never walks, not even from a fire, and dies in it.`);
  lore.push('Only a living human can kneel.');
  for (const { from, to } of v.spreads) {
    lore.push(`If the ${names[from]} burns for more than an hour, the fire spreads to the ${names[to]}.`);
  }
  if (v.den !== null) {
    lore.push(`A wolf lives in the ${names[v.den]} and only a fire there drives it out. Then it hunts people and sheep alike. Each hour it either kills one where it is or walks towards another.`);
  }
  if (v.bell) {
    lore.push(`At the end of hour ${v.bell.hour} the ${v.personIds[v.bell.ringer]} tolls the bell, if still human and in the ${names[v.bell.at]}, and if the ${names[v.bell.at]} hasn’t burned. Then everyone walks to the ${chapel} to kneel, unless the ${chapel} has burned.`);
  }
  return lore;
}

function list(parts: readonly string[]): string {
  return parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`;
}
