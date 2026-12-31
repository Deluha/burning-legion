import type { Level, Situation, Spot } from '../engine/index.ts';

// The picture is as wide as the narrowest phone we support, so its text is never shrunk much.
const COLUMN = 112;
const ROW = 146;
const BOX = { width: 106, height: 136 };
/** One below the other while they fit, and then in two columns of smaller print. */
const ROWS = 4;

type Figure = 'person' | 'sheep' | 'wolf' | 'demon' | 'crown';

interface Token {
  readonly figure: Figure;
  readonly name: string;
  /** Has the crown, on the head or in the claws. */
  readonly crowned: boolean;
}

/** The village at one moment. */
export function Picture({ level, now }: { level: Level; now: Situation }) {
  const { village: v, map } = level;
  const rows = Math.max(...Object.values(map).map(([, row]) => row)) + 1;
  const middle = ([column, row]: Spot): [number, number] => [(column + 0.5) * COLUMN, (row + 0.5) * ROW];
  const paths = v.links.flatMap((ends, from) => ends.filter((to) => to > from).map((to) => [from, to] as const));
  return (
    <svg class="picture" viewBox={`0 0 ${3 * COLUMN} ${rows * ROW}`} role="img" aria-label={inWords(level, now)}>
      {paths.map(([from, to]) => {
        const [x1, y1] = middle(map[v.placeIds[from]!]!);
        const [x2, y2] = middle(map[v.placeIds[to]!]!);
        return <line key={`${from}-${to}`} class="path" x1={x1} y1={y1} x2={x2} y2={y2} />;
      })}
      {v.placeIds.map((id, p) => {
        const [x, y] = middle(map[id]!);
        const state = now.places[id]!;
        const tokens = whoIsAt(level, now, id);
        const crowd = tokens.length > ROWS;
        const spot = (i: number): string => (crowd ? `${2 + (i % 2) * 52} ${66 + Math.floor(i / 2) * 17}` : `14 ${66 + i * 17}`);
        return (
          <g key={id} class={`place ${state}`} transform={`translate(${x - BOX.width / 2} ${y - BOX.height / 2})`}>
            <rect class="ground" width={BOX.width} height={BOX.height} rx="4" />
            <Building roof={v.roofs[p]!} thorns={v.thorns[p]!} />
            {state === 'burning' && <path class="flames" transform="translate(-3 0)" d="M34 46q-4-12 4-20q1 6 5 8q1-14 11-20q0 12 7 17q4-3 4-9q12 12 5 24z" />}
            {state === 'burnt' && <path class="soot" transform="translate(-3 0)" d="M32 44L58 18M42 46L70 18M54 46L78 22" />}
            <text class="name" x={BOX.width / 2} y="60">{id}{state !== 'untouched' && `: ${state}`}</text>
            {tokens.map((token, i) => (
              <g key={token.name} class={crowd ? 'crowd' : undefined} transform={`translate(${spot(i)})`}>
                <Drawing figure={token.figure} />
                {token.crowned && <path class="gold" d="M3 3L3-2L6 0L8-3L10 0L13-2L13 3z" />}
                <text x="18" y="13">{token.name}</text>
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

function Building({ roof, thorns }: { roof: boolean; thorns: boolean }) {
  if (roof) return <path class="ink" transform="translate(-3 0)" d="M36 46V24H76V46zM30 26L56 6L82 26zM51 46V34H61V46" />;
  if (thorns) return <path class="ink" transform="translate(-3 0)" d="M30 46L38 14L46 46M46 46L56 8L66 46M66 46L74 14L82 46M34 30L42 26M50 28L62 22M70 32L78 28" />;
  return <path class="ink" transform="translate(-3 0)" d="M36 44H76M40 38H72M56 38V20M50 20H62" />;
}

function Drawing({ figure }: { figure: Figure }) {
  switch (figure) {
    case 'person':
      return <path class="figure" d="M8 1a3 3 0 1 0 .1 0zM3 15L6 8H10L13 15z" />;
    case 'sheep':
      return <path class="figure sheep" d="M4 5a3 3 0 0 1 4-1a3 3 0 0 1 5 2a3 3 0 0 1-1 5H5a3 3 0 0 1-1-6zM5 11V15M11 11V15M1 6L4 8" />;
    case 'wolf':
      return <path class="figure" d="M2 1L6 4H10L14 1L13 9L8 15L3 9z" />;
    case 'demon':
      return <path class="figure demon" d="M2 0Q2 4 5 4H11Q14 4 14 0Q16 5 13 8L11 11L14 15H2L5 11L3 8Q0 5 2 0z" />;
    case 'crown':
      return <path class="figure gold" d="M2 13V4L5 8L8 3L11 8L14 4V13z" />;
  }
}

function whoIsAt({ village }: Level, { people, wolf, demons, crown }: Situation, place: string): Token[] {
  const tokens: Token[] = [];
  for (const [name, who] of Object.entries(people)) {
    if (who.is === 'dead' || who.at !== place) continue;
    const crowned = crown?.is === 'worn' && village.personIds.indexOf(name) === village.owner;
    tokens.push({ figure: who.is === 'sheep' ? 'sheep' : 'person', name, crowned });
  }
  if (wolf?.is === 'wolf' && wolf.at === place) tokens.push({ figure: 'wolf', name: 'wolf', crowned: false });
  demons.forEach((at, d) => {
    const name = demons.length > 1 ? `demon ${d + 1}` : 'demon';
    if (at === place) tokens.push({ figure: 'demon', name, crowned: crown?.is === 'carried' && crown.demon === d });
  });
  if (crown?.is === 'lying' && crown.at === place) tokens.push({ figure: 'crown', name: 'crown', crowned: false });
  return tokens;
}

/** The same for those who can't see the picture. */
function inWords(level: Level, now: Situation): string {
  const places = level.village.placeIds.map((id) => {
    const state = now.places[id] === 'untouched' ? '' : ` (${now.places[id]})`;
    const there = whoIsAt(level, now, id).map(
      ({ name, figure, crowned }) => name + (figure === 'sheep' ? ' as a sheep' : '') + (crowned ? ' with the crown' : ''),
    );
    return `${id}${state}: ${there.join(', ') || 'nobody'}`;
  });
  return `The village. ${places.join('. ')}.`;
}
