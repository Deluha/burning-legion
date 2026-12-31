/** The village as one drawn page: places, paths, and whoever is about. */
import { useMemo } from 'preact/hooks';
import type { Level, Situation, VillageEvent } from '../engine/index.ts';
import {
  Crown, CROWN_AT, Figure, Grave, Kneeling, KNEELING_CROWN_AT, MarginDemon, Place, Vine,
} from './art.tsx';
import type { Moment } from './performance.ts';

// One unit is about one pixel on the narrowest phones, so nothing is drawn much smaller than it is here.
const COLUMN = 112;
/** How tall a place is with one row of figures in front of it, and what a second row adds. */
const ROW = 152;
const SECOND = 60;
/** The strip of sky above the village, with the ledge the demon sleeps on. */
const SKY = 46;
/** Where the feet of the first and second row of figures stand, and how many fit side by side. */
const FEET = [136, 136 + SECOND];
const ABREAST = 3;

const PLACES = ['keep', 'mill', 'belfry', 'chapel', 'square', 'wood'] as const;
const PEOPLE = ['king', 'miller', 'ringer', 'child'] as const;
type PlaceKind = Parameters<typeof Place>[0]['kind'];
type Who = Parameters<typeof Figure>[0]['who'];

interface Token {
  readonly name: string;
  readonly who: Who;
  /** Null once it is dead or doesn't matter any more. */
  readonly at: string | null;
  readonly kneels: boolean;
}

interface Point {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

export interface PictureProps {
  readonly level: Level;
  /** The whole story, which decides how much room each row of places needs. */
  readonly moments: readonly Moment[];
  readonly at: number;
  readonly events: readonly VillageEvent[];
  readonly hours: number;
  /** The demon on the ledge: asleep, awake and free, or away in the village. */
  readonly ledge: 'asleep' | 'awake' | 'empty';
  /** Whether the demon still holds on to the ledge, because the page is in front of it. */
  readonly waiting: boolean;
  /** Whether the story is playing, so that sails turn and fires flicker. */
  readonly lively: boolean;
}

export function Picture({ level, moments, at, events, hours, ledge, waiting, lively }: PictureProps) {
  const { village: v } = level;
  const moment = moments[at]!;
  const { now, graves } = moment;
  const { corners, height } = useMemo(() => layOut(level, moments), [level, moments]);
  const width = 3 * COLUMN;
  const tokens = listTokens(level, now);
  const spots = arrange(level, corners, now);
  // Whoever has just died is still where they stood a moment ago.
  const earlier = at > 0 ? arrange(level, corners, moments[at - 1]!.now) : spots;
  const happened = moment.events.map((n) => events[n]!);
  const deadly = happened.some(({ kind }) => kind === 'dies');
  const tolls = happened.some(({ kind }) => kind === 'tolls');
  const middle = (place: string): Point => ({ x: corners[place]![0] + COLUMN / 2, y: corners[place]![1] + FEET[0]!, scale: 1 });
  const crown = whereCrown(level, now, tokens, spots, graves, corners);

  return (
    <svg class={`picture ${waiting ? 'waits' : lively ? 'lively' : ''} ${deadly ? 'deadly' : ''}`} viewBox={`-3 0 ${width + 6} ${height}`} role="img" aria-label={inWords(level, now)}>
      <g class="sun" style={{ transform: `translate(${26 + (moment.hour / hours) * 210}px, ${34 - 16 * (moment.hour / hours) * (1 - moment.hour / hours)}px)` }}>
        <path class="rays" d="M0-15V-11M0 15V11M-15 0H-11M15 0H11M-10-11L-8-8M10 11L8 8M10-11L8-8M-10 11L-8 8" />
        <circle r="8" />
        <path class="face" d="M-4-1.5h2.5M1.5-1.5H4M-3 3q3 2.500 6 0" />
      </g>
      <Vine length={width} />
      <g class="paths">
        {v.links.flatMap((ends, from) => ends.filter((to) => to > from).map((to) => {
          const [a, b] = [middle(v.placeIds[from]!), middle(v.placeIds[to]!)];
          const bend = (from + to) % 2 === 0 ? 9 : -9;
          return <path key={`${from}-${to}`} d={`M${a.x} ${a.y - 16}Q${(a.x + b.x) / 2 + bend} ${(a.y + b.y) / 2} ${b.x} ${b.y - 16}`} />;
        }))}
      </g>
      {ledge !== 'empty' && (
        <g transform={`translate(${width - 32} ${SKY})`}>
          <path class="ledge" d="M-27 0Q-10 1.5 0 0T27 0" />
          <MarginDemon awake={ledge === 'awake'} />
        </g>
      )}

      {v.placeIds.map((id, p) => {
        const [x, y] = corners[id]!;
        const state = now.places[id]!;
        const kind: PlaceKind = p === v.chapel ? 'chapel' : p === v.bell?.at ? 'belfry' : p === v.square ? 'square'
          : PLACES.find((each) => each === id) ?? (v.roofs[p] ? 'house' : v.thorns[p] ? 'wood' : 'field');
        const dead = Object.keys(graves).filter((who) => graves[who] === id);
        return (
          <g key={id} class={`place ${state}${tolls && v.bell?.at === p ? ' tolling' : ''}`} transform={`translate(${x} ${y})`}>
            <g transform="translate(4 0)"><Place kind={kind} state={state} /></g>
            {dead.map((who, i) => <g key={who} transform={`translate(${13 + i * 13} 82)`}><g class="grave"><Grave /></g></g>)}
            <text class="name" x={COLUMN / 2} y="93">{id}{state !== 'untouched' && `: ${state}`}</text>
          </g>
        );
      })}

      {/* Each keeps its place in the list, or its walk from one place to the next would be cut short. */}
      {tokens.map((token) => {
        const spot = spots[token.name] ?? earlier[token.name] ?? (graves[token.name] ? middle(graves[token.name]!) : undefined);
        return spot && (
          <g key={token.name} class={`token ${token.at === null ? 'left' : ''}`} style={{ transform: move(spot) }}>
            <g class={token.who === 'demon' ? 'climbs' : undefined} style={token.who === 'demon' ? climb(spot, width) : undefined}>
              {token.kneels ? <Kneeling who={token.who as Parameters<typeof Kneeling>[0]['who']} /> : <Figure who={token.who} />}
              <text y="11">{token.name}</text>
            </g>
          </g>
        );
      })}
      {crown && (
        <g class="token" style={{ transform: move(crown) }}>
          <Crown />
          {crown.lies && <text y="11">crown</text>}
        </g>
      )}

      {happened.map((event, i) => {
        const from = earlier[event.subject];
        if (!from || (event.kind !== 'dies' && event.kind !== 'becomes a sheep')) return null;
        return (
          <g key={`${moment.hour}-${moment.events[i]}`} transform={`translate(${from.x} ${from.y - 16})`} aria-hidden="true">
            {event.kind === 'dies'
              ? <path class="blow" d="M-15-15Q-3-5 6 16M-6-19Q5-6 13 11M4-20Q13-10 18 3" />
              : <path class="spell" d="M-18 6q-7-9 2-13q-1-11 10-9q6-9 14-1q10-1 8 9q8 7-1 12q-2 9-11 6q-8 7-13 0q-9 2-9-4z" />}
          </g>
        );
      })}
    </svg>
  );
}

/** Where the top left corner of each place is. Stays the same for the whole story. */
type Corners = Readonly<Record<string, readonly [number, number]>>;

function layOut(level: Level, moments: readonly Moment[]): { corners: Corners; height: number } {
  const places = Object.entries(level.map);
  const heights = Array.from({ length: Math.max(...places.map(([, [, row]]) => row)) + 1 }, (_, row) => {
    const here = places.filter(([, spot]) => spot[1] === row).map(([place]) => place);
    const crowded = moments.some(({ now }) => here.some((place) => whoStands(level, now, place).length > ABREAST));
    return crowded ? ROW + SECOND : ROW;
  });
  const top = (row: number): number => SKY + heights.slice(0, row).reduce((sum, height) => sum + height, 0);
  return {
    corners: Object.fromEntries(places.map(([place, [column, row]]) => [place, [column * COLUMN, top(row)]])),
    height: top(heights.length) + 2,
  };
}

function move({ x, y, scale }: Point): string {
  return `translate(${x}px, ${y}px) scale(${scale})`;
}

/** From the ledge into the picture. */
function climb({ x, y }: Point, width: number): Record<string, string> {
  return { '--from-x': `${width - 32 - x}px`, '--from-y': `${SKY - y}px` };
}

/** Everyone in the village, always in the same order. */
function listTokens({ village: v }: Level, { people, places, wolf, demons }: Situation): Token[] {
  const chapel = v.placeIds[v.chapel]!;
  return [
    ...Object.entries(people).map(([name, it]): Token => {
      const at = it.is === 'dead' ? null : (it.at ?? null);
      const who = it.is === 'sheep' ? 'sheep' : (PEOPLE.find((each) => each === name) ?? 'person');
      return { name, who, at, kneels: it.is === 'human' && at === chapel && places[chapel] === 'untouched' };
    }),
    ...(wolf ? [{ name: 'wolf', who: 'wolf' as const, at: wolf.is === 'wolf' ? wolf.at : null, kneels: false }] : []),
    ...demons.map((at, d) => ({ name: demons.length > 1 ? `demon ${d + 1}` : 'demon', who: 'demon' as const, at, kneels: false })),
  ];
}

/** Who takes up room in front of this place. A crown on the ground does too. */
function whoStands(level: Level, now: Situation, place: string): string[] {
  const here = listTokens(level, now).filter(({ at }) => at === place).map(({ name }) => name);
  return now.crown?.is === 'lying' && now.crown.at === place ? [...here, 'crown'] : here;
}

function arrange(level: Level, corners: Corners, now: Situation): Record<string, Point> {
  const spots: Record<string, Point> = {};
  for (const [place, [left, top]] of Object.entries(corners)) {
    const here = whoStands(level, now, place);
    const abreast = Math.max(ABREAST, Math.ceil(here.length / FEET.length));
    const scale = ABREAST / abreast;
    here.forEach((name, i) => {
      const row = Math.floor(i / abreast);
      const inRow = Math.min(abreast, here.length - row * abreast);
      spots[name] = {
        x: left + COLUMN / 2 + ((i % abreast) - (inRow - 1) / 2) * (COLUMN / abreast),
        y: top + FEET[row]!,
        scale,
      };
    });
  }
  return spots;
}

function whereCrown(
  { village: v }: Level, { crown }: Situation, tokens: readonly Token[], spots: Record<string, Point>,
  graves: Readonly<Record<string, string>>, corners: Corners,
): (Point & { lies: boolean }) | null {
  if (!crown) return null;
  if (crown.is === 'lying') return { ...spots['crown']!, lies: true };
  const owner = v.owner === null ? '' : v.personIds[v.owner]!;
  const bearer = crown.is === 'worn'
    ? tokens.find(({ name }) => name === owner)!
    : tokens.filter(({ who }) => who === 'demon')[crown.demon]!;
  const spot = spots[bearer.name];
  if (!spot) {
    // Even death doesn't take it off the king.
    const at = graves[owner];
    if (at === undefined) return null;
    const i = Object.keys(graves).filter((who) => graves[who] === at).indexOf(owner);
    const [left, top] = corners[at]!;
    return { x: left + 13 + i * 13, y: top + 71, scale: 0.7, lies: false };
  }
  const [dx, dy] = bearer.kneels ? KNEELING_CROWN_AT[bearer.who as keyof typeof KNEELING_CROWN_AT] : CROWN_AT[bearer.who];
  return { x: spot.x + dx * spot.scale, y: spot.y + dy * spot.scale, scale: spot.scale, lies: false };
}

/** The same for those who can't see the picture. */
function inWords(level: Level, now: Situation): string {
  const { people, crown } = now;
  const { village: v } = level;
  const tokens = listTokens(level, now);
  const places = v.placeIds.map((id) => {
    const state = now.places[id] === 'untouched' ? '' : ` (${now.places[id]})`;
    const demon = crown?.is === 'carried' ? tokens.filter(({ who }) => who === 'demon')[crown.demon]?.name : undefined;
    const wearer = crown?.is === 'worn' && v.owner !== null ? v.personIds[v.owner] : demon;
    const there = tokens.filter(({ at }) => at === id).map(
      ({ name }) => name + (people[name]?.is === 'sheep' ? ' as a sheep' : '') + (name === wearer ? ' with the crown' : ''),
    );
    if (crown?.is === 'lying' && crown.at === id) there.push('crown');
    return `${id}${state}: ${there.join(', ') || 'nobody'}`;
  });
  return `The village. ${places.join('. ')}.`;
}
