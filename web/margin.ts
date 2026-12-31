/**
 * What the demon writes in the margin beside each clause: how it kept your word.
 *
 * A note may only claim what really happened, and only lean on a rule printed in the book.
 */
import { describeHow, type Clause, type Kept, type Story, type Village } from '../engine/index.ts';

export interface MarginNote {
  readonly text: string;
  /** The rule of reading it used, counted from 1. Null if it simply obeyed. */
  readonly rule: number | null;
  /** The hour it is about, or null if it is about the whole pact. */
  readonly hour: number | null;
}

export function marginNote(v: Village, clause: Clause, { how, events }: Kept, story: Story): MarginNote {
  const end = story.situations.at(-1)!;
  const shown = events.map((n) => story.events[n]!);
  const I = v.demons > 1 ? 'We' : 'I';
  const note = (text: string, rule: number | null = null, hour = shown[0]?.hour ?? null): MarginNote => ({ text, rule, hour });
  if (how === 'broken') return note(`${describeHow(how)}.`);
  if (how === 'never came') return note(`The bell never tolled, so ${I === 'I' ? 'I' : 'we'} owed you nothing.`, 1);

  const people = Object.entries(end.people);
  const those = (is: string): string[] => people.filter(([, who]) => who.is === is).map(([name]) => name);
  const chapel = v.placeIds[v.chapel]!;
  const owner = v.owner === null ? '' : v.personIds[v.owner]!;

  switch (clause.kind) {
    case 'crown on altar': {
      const hour = shown.find(({ kind }) => kind === 'sets crown down')?.hour;
      if (clause.when === 'pact ends') return note(`${I} set the crown on your altar in hour ${hour}, as you asked.`);
      const toll = shown.find(({ kind }) => kind === 'tolls')!.hour;
      const still = end.crown?.is === 'lying' && end.crown.at === chapel;
      return still || end.crown?.is === 'worn'
        ? note('The crown lay on your altar when the bell tolled, as you asked.', null, toll)
        : note(
          'The crown lay on your altar when the bell tolled. You asked for no other moment.', 1,
          story.events.find(({ kind, hour }) => kind === 'takes crown' && hour > toll)?.hour ?? toll,
        );
    }
    case 'crown worn': {
      const fate = end.people[owner]?.is;
      const crowned = `The ${owner} put on the crown in hour ${shown[0]?.hour}.`;
      return fate === 'human' ? note(`${crowned} ${I} only had to bring it.`)
        : note(`${crowned} The ${owner} wears it still, ${fate === 'dead' ? 'though dead' : 'though a sheep'}.`);
    }
    case 'kneel': {
      const kneeling = people.filter(([, who]) => who.is === 'human' && who.at === chapel).map(([name]) => name);
      const lastly = shown.at(-1)?.hour ?? null;
      if (how === 'no longer fits') return note('No living human was left, so nobody had to kneel.', 3, lastly);
      if (clause.who === 'everyone') {
        const lost = [...those('dead'), ...those('sheep')];
        return lost.length === 0 ? note('Everyone knelt, as you asked.', null, lastly)
          : note(`Every living human knelt: ${the(kneeling)}. ${sentence(the(lost))} ${lost.length > 1 ? 'were living humans' : 'was a living human'} no longer.`, 3, lastly);
      }
      return note(`${sentence(the(typeof clause.who === 'number' ? kneeling : [clause.who]))} knelt, as you asked.`, null, lastly);
    }
    case 'spare': {
      const { who, from } = clause;
      const named = v.personIds.includes(who);
      // Turned and killed within one hour: that is a death and not a change.
      const briefly = story.events.filter(({ kind, subject }) =>
        kind === 'becomes a sheep' && (subject === who || (!named && (subject !== 'wolf' || who === 'nothing living'))));
      if (from === 'change' && briefly.length > 0) {
        return note(`${sentence(the(briefly.map(({ subject }) => subject)))} died within the hour of being turned.`, null, briefly[0]!.hour);
      }
      if (how === 'obeyed') {
        if (who === 'wolf') return note('The wolf lives.');
        if (named) return note(from === 'die' ? `The ${who} lives.` : `The ${who} is as human as ever.`);
        if (who === 'nothing living') return note(from === 'die' ? 'Nothing died.' : 'Nothing was changed.');
        if (from === 'change') return note(`${I} turned nobody into a sheep.`);
        const sheep = those('sheep');
        return sheep.length === 0 ? note('Nobody died.') : note('Nobody died. A sheep is still alive.');
      }
      if (from === 'change') {
        return note(named ? `The ${who} died, and the dead can’t be changed.` : 'They died, and the dead can’t be changed.');
      }
      if (who === 'wolf') return note('There was no wolf left to die, only a sheep.', 2);
      if (named) {
        return note(end.people[who]!.is === 'dead'
          ? `The ${who} became a sheep first. What died was not the ${who}.`
          : `The ${who} became a sheep. There is no ${who} left to die.`, 2);
      }
      return those('dead').length > 0
        ? note(`${sentence(the(those('dead')))} became ${those('dead').length > 1 ? 'sheep' : 'a sheep'} first. No human died.`, 2)
        : note('They became sheep. No human is left to die.', 2);
    }
    case 'no fire':
      return note(clause.where === 'nothing' ? 'Nothing burned.'
        : clause.where === 'no roof' ? 'Not one roof burned.' : `The ${clause.where} never burned.`);
    case 'bell tolls':
      return note(`The bell tolled in hour ${shown[0]?.hour}, as you asked.`);
    case 'wolf stays':
      return how === 'obeyed' ? note(`The wolf never left the ${v.placeIds[v.den!]}.`)
        : end.wolf?.is === 'dead' ? note(`The wolf died in the ${v.placeIds[v.den!]}. It never left.`)
        : note('There is no wolf any more, only a sheep.', 2);
    case 'keep out': {
      const never = `${I} never set foot in the ${clause.where}.`;
      if (how === 'obeyed') return note(never);
      const others = (['fire', 'wolf'] as const).filter((who) => shown.some(({ by }) => by === who));
      return note(`${never} ${sentence(the(others))} did.`, 4);
    }
  }
}

/** "the king, the miller and the child" */
function the(names: readonly string[]): string {
  const each = names.map((name) => `the ${name}`);
  return each.length < 2 ? each.join('') : `${each.slice(0, -1).join(', ')} and ${each.at(-1)}`;
}

function sentence(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}
