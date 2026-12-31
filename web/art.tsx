// Every line is cut, not stroked: paths are sampled, wobbled a little, and turned into filled shapes that
// swell away from the light (upper left) and taper to a point, like a knife line in pear wood.
// A drawing is a string of marks, "kind width colour[.opacity]: numbers or path", painted in order:
//   S shape   B block without outline   C cut line   T cut tapered at both ends   P pole   L limb: a pole with an ink edge
//   O outlined dots, D plain dots: x y r        E eyes: x y gap size look      H hatching: x y dx dy count stepx stepy
//   R ruin with a charred top: foot, broken profile, foot     K courses of stone: x y width       J briar      X embers: x y      F flame: x y size shape      U another drawing: x y [size turn]
import type { ComponentChildren } from 'preact';

export type PlaceKind = 'keep' | 'mill' | 'belfry' | 'chapel' | 'square' | 'wood' | 'house' | 'field';
export type PlaceState = 'untouched' | 'burning' | 'burnt';
export type Praying = 'king' | 'miller' | 'ringer' | 'child' | 'person';
export type Who = Praying | 'sheep' | 'wolf' | 'demon';
type P = readonly [number, number];

// ---------- the knife ----------
const nums = (s: string) => (s.match(/-?(\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
const SIZE: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, Q: 4 };
/** Samples a path (M L H V Q Z, absolute or relative) into wobbled points, one list per subpath. */
const sample = (d: string): P[][] => {
  const out: P[][] = [];
  let cur: P[] = [], x = 0, y = 0;
  const add = (px: number, py: number) => {
    const q: P = [px + 0.3 * Math.sin(py * 0.5 + px * 0.23), py + 0.3 * Math.sin(px * 0.47 - py * 0.19)], l = cur[cur.length - 1];
    if (!l || Math.hypot(l[0] - q[0], l[1] - q[1]) > 0.08) cur.push(q);
  };
  for (const [, c = 'M', rest = ''] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const up = c.toUpperCase(), rel = c !== up, k = SIZE[up] ?? 0, n = nums(rest);
    for (let i = 0; k && i + k <= n.length; i += k) {
      const a = n.slice(i, i + k).map((v, j) => v + (rel ? (up === 'V' || (up !== 'H' && j % 2) ? y : x) : 0)), g = (j: number) => a[j] ?? 0;
      const ex = up === 'V' ? x : up === 'H' ? g(0) : g(k - 2), ey = up === 'H' ? y : g(k - 1);
      if (up === 'M' && !i) { out.push(cur = []); add(ex, ey); }
      else {
        const cx = k > 2 ? g(0) : (x + ex) / 2, cy = k > 2 ? g(1) : (y + ey) / 2, len = Math.hypot(ex - x, ey - y);
        const s = Math.max(1, Math.min(24, Math.ceil(k > 2 ? 3 + (len + Math.hypot(cx - x, cy - y)) / 1.6 : len / 5)));
        for (let t = 1; t <= s; t++) { const u = t / s, v = 1 - u; add(v * v * x + 2 * v * u * cx + u * u * ex, v * v * y + 2 * v * u * cy + u * u * ey); }
      }
      x = ex; y = ey;
    }
  }
  return out;
};
const str = (p: readonly P[]) => p.length ? 'M' + p.map(q => +q[0].toFixed(1) + ' ' + +q[1].toFixed(1)).join('L') + 'Z' : '';
const at = (p: readonly P[], i: number): P => p[(i + p.length) % p.length] ?? [0, 0];
const memo = new Map<string, string>();
const keep = (key: string, make: () => string) => { let v = memo.get(key); if (v === undefined) memo.set(key, v = make()); return v; };

/** The outer (side 1) or inner (side -1) edge of a shape's outline. open: the outline fades out over this height at the foot. */
const edge = (d: string, w: number, side: number, open = 0) => keep(`${side}|${w}|${open}${d}`, () => sample(d).map(raw => {
  const a0 = at(raw, 0), z = at(raw, -1), p = Math.hypot(a0[0] - z[0], a0[1] - z[1]) < 0.1 ? raw.slice(0, -1) : raw;
  const o = p.reduce((s, q, i) => { const r = at(p, i + 1); return s + q[0] * r[1] - r[0] * q[1]; }, 0) > 0 ? 1 : -1, foot = Math.max(...p.map(q => q[1]));
  return str(p.map((q, i): P => {
    const a = at(p, i - 1), b = at(p, i + 1), l1 = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1, l2 = Math.hypot(b[0] - q[0], b[1] - q[1]) || 1;
    let nx = (q[1] - a[1]) / l1 + (b[1] - q[1]) / l2, ny = -(q[0] - a[0]) / l1 - (b[0] - q[0]) / l2;
    const l = Math.hypot(nx, ny) || 1;
    nx *= o / l; ny *= o / l;
    const h = w * 0.5 * (1 + 0.42 * (nx * 0.6 + ny * 0.8) + 0.13 * Math.sin(q[0] * 0.9 + q[1] * 0.7)) * Math.min(1.7, 2 / l) * side * (open ? Math.min(1, Math.max(0, (foot - q[1]) / open - 0.15)) : 1);
    return [q[0] + nx * h, q[1] + ny * h];
  }));
}).join(''));

/** Cut lines. C: blunt start and pointed end, T: pointed at both ends, P: a pole. */
const line = (d: string, w: number, e: string) => keep(e + w + '|' + d, () => sample(d).map(p => {
  const L: P[] = [], R: P[] = [], n = p.length - 1;
  p.forEach((q, i) => {
    const a = p[Math.max(0, i - 1)] ?? q, b = p[Math.min(n, i + 1)] ?? q, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = i / n;
    const h = w * 0.5 / l * (e === 'P' ? 1 + 0.14 * Math.sin(q[0] * 0.5 + q[1] * 0.37) : e === 'T' ? Math.sin(Math.PI * t) ** 0.7 : Math.min(1, 0.6 + t * 3) * (1 - t) ** 0.65);
    const nx = (a[1] - b[1]) * h, ny = (b[0] - a[0]) * h;
    L.push([q[0] + nx, q[1] + ny]); R.push([q[0] - nx, q[1] - ny]);
  });
  return str([...L, ...R.reverse()]);
}).join(''));
const thorns = (d: string) => keep('J' + d, () => sample(d).map(p => p.map((q, i) => {
  if (i % 4 !== 2 || i > p.length - 2) return '';
  const b = at(p, i + 1), l = Math.hypot(b[0] - q[0], b[1] - q[1]) || 1, tx = (b[0] - q[0]) / l, ty = (b[1] - q[1]) / l, s = i % 8 > 4 ? 5.6 : -5.6;
  return str([[q[0] - tx * 2, q[1] - ty * 2], [q[0] + tx * 2, q[1] + ty * 2], [q[0] - ty * s + tx * 2.4, q[1] + tx * s + ty * 2.4]]);
}).join('')).join(''));

// ---------- marks ----------
const paint = (f: string) => { const [c, o] = f.split('.'); return { fill: `var(--${c})`, 'fill-opacity': o && '.' + o }; };
const Cut = ({ d, w, f = 'ink', e = 'C' }: { d: string; w: number; f?: string; e?: string }) => <path d={line(d, w, e)} {...paint(f)} />;
/** Bare page, a wash printed slightly off register, and the cut outline. */
const Shape = ({ d, f, w, open }: { d: string; f: string; w: number; open?: number }) => { const i = edge(d, w, -1, open); return <>
  <path d={i} fill="var(--leaf)" />{f !== 'leaf' && <path d={i} {...paint(f)} transform="translate(.45 .4)" />}
  <path d={edge(d, w, 1, open) + i} fill="var(--ink)" fill-rule="evenodd" /></>; };
/** A round shape; k makes it uneven. */
const oval = (x: number, y: number, a: number, b = a, k = 0) => 'M' + Array.from({ length: 41 }, (_, i) => { const t = i * Math.PI / 20, q = k * (Math.sin(3 * t + 1) + 0.7 * Math.sin(5 * t) + 0.4 * Math.sin(9 * t));
  return `${(x + (a + q) * Math.cos(t)).toFixed(2)} ${(y + (b + q) * Math.sin(t)).toFixed(2)}`; }).join('L') + 'Z';
const each = <R,>(s: string, k: number, f: (...n: number[]) => R): R[] => { const n = nums(s), out: R[] = []; for (let i = 0; i < n.length; i += k) out.push(f(...n.slice(i, i + k))); return out; };
/** n hatch lines of uneven length. */
const hatch = (x = 0, y = 0, dx = 0, dy = 0, n = 0, sx = 0, sy = 0) => Array.from({ length: n }, (_, i) => { const k = [1, 0.72, 0.92, 0.6, 0.85][i % 5] ?? 1; return `M${x + i * sx} ${y + i * sy}l${dx * k} ${dy * k}`; }).join('');
const Eye = ({ x, y, s, look, shut }: { x: number; y: number; s: number; look: number; shut?: boolean | undefined }) => shut ? <Cut d={`M${x - 2.2} ${y - 0.6}q2.2 2.8 4.4 .2`} w={1.4} e="T" /> : <>
  <path d={edge(oval(x, y, 2 * s, 1.6 * s), 0, 1)} fill="var(--leaf)" />
  <Cut d={`M${x - 2.5 * s} ${y - 0.3}q${2.4 * s} ${-2.9 * s} ${5 * s} 0`} w={1.4 * s} e="T" /><circle cx={x + 0.95 * look * s} cy={y} r={1.15 * s} fill="var(--ink)" /></>;
const G = ({ x = 0, y = 0, s = 1, r = 0, c, children }: { x?: number; y?: number; s?: number; r?: number; c?: string | undefined; children?: ComponentChildren }) =>
  <g transform={`translate(${x} ${y})${r ? ` rotate(${r})` : ''}${s !== 1 ? ` scale(${s} ${Math.abs(s)})` : ''}`}>{c ? <g class={c}>{children}</g> : children}</g>;

const Ink = ({ t, shut }: { t: string; shut?: boolean | undefined }) => <>{t.split('|').map(m => {
  const [, k = '', v, f = '', d = ''] = /^\s*([A-Z])([\d.]*)([a-z.\d]*):(.*)$/.exec(m) ?? [], w = +(v || (k === 'S' ? 1.25 : 1)), c = f || 'ink';
  switch (k) {
    case 'S': return <Shape d={d} f={f || 'leaf'} w={w} />;
    case 'B': return <path d={edge(d, 0, 1)} {...paint(c)} />;
    case 'L': return <><Cut d={d} w={w} e="P" /><Cut d={d} w={w - 2.2} e="P" f="leaf" /><Cut d={d} w={w - 2.2} e="P" f={f || 'leaf'} /></>;
    case 'O': return each(d, 3, (x = 0, y = 0, r) => <Shape d={oval(x, y, r ?? 1)} f={f || 'leaf'} w={w} />);
    case 'D': return each(d, 3, (x, y, r) => <circle cx={x} cy={y} r={r} {...paint(c)} />);
    case 'E': return each(d, 5, (x = 0, y = 0, gap = 0, s = 1, look = 1) => <>{(gap ? [0, gap] : [0]).map(g => <Eye x={x + g} y={y} s={s} look={look} shut={shut} />)}</>);
    case 'H': return <Cut d={each(d, 7, hatch).join('')} w={w} f={c} />;
    case 'R': { const q = each(d, 2, (x = 0, y = 0): P => [x, y]), top = q.slice(1, -1); return <><Shape d={str(q)} f="faint.8" w={1.25} />
      <path d={edge(str([...top, ...top.map(([x, y], i): P => [x, Math.min(y + (i % 2 ? 3 : 8), 78)]).reverse()]), 0, 1)} fill="var(--ink)" /></>; }
    case 'K': return <Cut d={each(d, 3, (x, y, l) => `M${x} ${y}h${l}v3`).join('')} w={w} f={c} />;
    case 'J': return <><path d={thorns(d)} fill="var(--ink)" /><Cut d={d} w={w} e="P" /><Cut d={d} w={w - 2.2} e="P" f={c} /></>;
    case 'X': return <path d={each(d, 2, (x, y) => `M${x} ${y}q-.8-2.4 1-2.8l1.2-2l1 2.2q1.6 .8 .8 2.6Z`).join('')} fill="var(--flame)" stroke="var(--ink)" stroke-width=".5" />;
    case 'F': return each(d, 4, (x, y, s = 1, n = 0) => <G x={x} y={y} s={s}><Fire n={n} a="flame" b="gold" w={1.6 / Math.abs(s)} cuts={Math.abs(s) > 0.6} /></G>);
    case 'U': return each(d, 4, (x, y, s, r) => <G x={x} y={y} s={s} r={r} c={f === 'sails' || f === 'bell' ? f : undefined}><Ink t={BIT[f] ?? ''} shut={shut} /></G>);
    default: return <Cut d={d} w={w} f={c} e={k} />;
  }
})}</>;

const TONGUES: [string, string][] = [
  ['M-9 0Q-15-9-11-18Q-9.6-22-10-27Q-7-23-4-17Q-7-26-2-33Q1-39-2-47Q9-39 9-29Q9-25 7-21Q10-25 10-32Q18-20 13-7Q11-2 8 0Q0 2.4-9 0Z', 'M-6 0Q-10-7-7-15Q-4-10-1-12Q-3-19 1-25Q2.6-29 2-34Q8-24 5-14Q8-16 10-19Q12-8 5 0Q0 2-6 0Z'],
  ['M-8 0Q-15-10-10-20Q-7-30-13-41Q-1-36-1-21Q6-28 3-38Q15-28 10-12Q14-15 14-20Q17-6 7 0Q0 2.4-8 0Z', 'M-5 0Q-10-8-6-16Q-3-23-6-31Q1-25-1-13Q5-17 6-26Q10-18 6-8Q8-8 10-10Q11-4 4 0Q0 2-5 0Z'],
  ['M-7 0Q-15-9-12-21Q-10-16-6-14Q-9-26-3-36Q2-46-3-60Q10-52 11-39Q11-31 8-26Q12-29 13-36Q19-14 7 0Q0 2.4-7 0Z', 'M-5 0Q-10-5-9-12Q-6-7-3-10Q-5-20 0-28Q4-36 3-46Q11-32 4-18Q8-18 11-23Q13-8 4 0Q0 2-5 0Z'],
  ['M-8 0Q-14-8-12-18Q-11-26-14-35Q-5-31-4-19Q1-28-2-40Q-3-48-4-54Q12-44 9-21Q13-24 14-29Q18-9 7 0Q0 2.4-8 0Z', 'M-5 0Q-10-7-8-14Q-7-19-9-24Q-3-20-3-9Q4-22 3-40Q11-28 6-13Q9-13 11-17Q12-6 4 0Q0 2-5 0Z'],
];
const Fire = ({ n, a, b, w, cuts }: { n: number; a: string; b: string; w: number; cuts: boolean }) => { const [o, i] = TONGUES[((n % 4) + 4) % 4] ?? ['', '']; return <g class="flicker">
  <path d={edge(o, w, 1, 9)} fill="var(--ink)" /><path d={edge(o, w, -1, 9)} {...paint(a)} /><path d={edge(i, 0, 1)} {...paint(b)} />{cuts && <Cut d="M-3-3Q-5-9-3-15M4-3Q6-8 5-13" w={w} f={a} />}</g>; };
export const Tongue = ({ n }: { n: number }) => <Fire n={n} a="green" b="bright" w={1.8} cuts />;

// ---------- parts drawn more than once ----------
const BIT: Record<string, string> = {
  quill: `C1.5:M-.6-12L.8 7|S1.1red:M0-2L-3.4-4.4-2.4-6-5-8.6Q-4.8-15 1.6-20q3.8 6 2 11.4L5-7 3-5.4l.2 2Z|C1.1leaf:M1-18Q-1.6-12 0-1|C.9leaf:M-.6-9l-2.8-1.8M0-8l2.6-2.4`,
  hand: `S1clay.22:M-1.9 0Q-1.8-1.8 0-1.8 2-1.7 1.9 0 1.8 1.7 0 1.7-1.9 1.7-1.9 0Z`,
  claw: `S1bright:M-2.1 0Q-2-2 0-2q2.2.1 2.1 2Q2 1.9 0 1.9-2.1 1.9-2.1 0Z`,
  shoe: `B:M-2.4 0l.2-3.4H1.4Q4-2.2 5.4 0Z`,
  handbell: `P2.2:M0-1V5|D:.2 16 1.8|Sgold:M0 3.5q4 .5 4 5Q4 12 6.5 14 0 17-6 14q2-2 2-5.5.5-4.5 4-5Z|T:M-4 11.5q4 1.5 8 0`,
  bird: `S1.1slate.7:M-4 .4q0-4.8 4-4.8.6-3.6 3.6-3L6.4-5.6 4-4.6Q3.6.6-.6.8l-6 1.6Z|C:M-2-2l4 .4|P1:M-1 0V3M1 0V3|D:3.2 -5.8 .8`,
  cat: `P2.2:M4-1q6 1 4.4 7|Sfaint:M-4.6 0Q-6-7-2.4-9.4L-3-14l3 2H2.4L5-14 4.6-8.8Q6.4-4 4.8 0Z|D.6leaf:-.8 -9.4 .9 2.4 -9.4 .9`,
  sheaf: `Sgold.8:M-9 0q4-10 5-15-4-9-9-14l4.5-1 .5-4 4 2.5L-1-36l3.5 4L6-34.5l2 4 5 1Q7-22 4.5-15 5-8 9.5 0 0 1.5-9 0Z|C1.3:M-2-17L-7-28M0-17L-1-32M2-17L6-29M-2-12L-5-1.5M0-12V-1.5M2-12L5.5-1.5|P2.8:M-5-14.5q5 2 10-.5|P1red:M-4-14.5Q0-13 4-15`,
  bell: `P3:M0-2V3|D:0 22.4 2.6|S1.5gold:M0 .5q7.5.5 8 8 .5 5.5 5 10-13 4-25.5.5Q-8 14-8 8.5-7.5 1 0 .5Z|T1.1:M-9 15q9 2.5 18 0`,
  arm: `P2.2:M0 0V-30|S1.15sand.55:M.5-8L9-9V-29L.5-29.5Z|P.9:M1-14l8-.5m-8-5H9m-8-5H9M5-9V-29`,
  sails: `Uarm:0 0 1 0 0 0 1 90 0 0 1 180 0 0 1 270|D:0 0 3.4|Dgold:0 0 1.4`,
  window: `S1.1blue:M-3 0V-8.5Q-2.5-13 0-14q3 1 3 5.5V0Z|P.9leaf:M0-12.5V-1`,
  // smoke: a fat cloud over a fire, and three thin wisps over cold ash
  puff: `Sfaint.35:M-3 1Q5 0 6-6 2-9 4-13q1-5 6-4 1-6.5 7-6 6 .5 6 6 5.5 2 4 7-2 4.5-7 3-3 5-8 2.5Q9 2-3 5Z|C1.2:M8-12q2-4 5-1.5.5 3.5-2.5 3M17-19q5 0 4 4.5-2 2-3.5 0M5-1Q9-2.5 9.5-6`,
  wispa: `C2.6faint:M0 0Q-5-5-1-10q6-5 1-12-2-3 1-6`,
  wispb: `C2.8faint:M0 0Q5-4 2-9q-5-5 0-9 5-2 5 2.5-1.5 2-3 .5`,
  wispc: `C2.2faint:M0 0Q-2-6 2-10q4-5 1-10|C1.6faint:M-3-4Q-7-9-4-15`,
  ground: `T2.2:M1 79.5Q20 81 42 80q24-1 61 .5|S1slate.45:M5 79.5q0-4 4-4 4 .5 4.5 4Z|S1slate.45:M12 80q1-3 3.5-3 3 .5 3 3Z|C1.3:M95 80l-2.5-4.5M96 80V74m1 6l3-4.5M22 80l-1.5-3.5M23 80l1.5-4`,
  ash: `Sfaint.6:M4 80q4-5.5 14-3.5 10-4 20 0 14-3 26 .5 12-4.5 22-.5Q95 75 101 80Z|H1leaf:14 78.8 5 -.4 8 9.6 0`,
  tree: `C4:M-8-36q-6-7-13-6m12 4q-6-12-2-25M3-46Q1-58 8-70m6 31q10-7 10-19|C2.4:M-14-41.5Q-19-48-19-54m6.5 3Q-17-55-17-62M21.5-47Q27-49 31-55M3-59q-4-6-2-12|Sfaint.55:M-9 1q6-11 4-25-1-8-6-15 7 2 11 7 3-8 3-18 5 8 4 16 5-3 10-9-2 11-7 19Q7-12 13 1 7-2 3 0-2-3-9 1Z|C1.4:M0-3Q3-14 0-28M5-6Q5-16 6-26|B:M1-19q1-4 3.5-1.5Q5-16 3-15q-2-.5-2-4Z`,
  kinghead: `Sslate.45:M-5-11Q-9.5-6-8.5 2 0 4 9 2q1-8-3-13Z|S1.25clay.22:M-6-9q-.5-6 6-6 7 0 6.5 6Q6.5-2 0-1-6-3-6-9Z|
    Sslate.3:M-6.5-6q4 2 7.5 1Q4-4 7-6.5 9 1 6 6q-1.5 4-5 8-2.5-4-5.5-7Q-8 1-6.5-6Z|C1:M-3.5-.5Q-4 3-1.5 7M0 0Q0 5 1 9.5M4-1q.5 4-1.5 8|C1.8:M1-5q-3-.5-6 3M1-5q3-.5 5.5 3|E:-2 -9 5.4 1.05 1|C1.1:M1.5-9q3 3-.5 3`,
  millerhead: `Sclay.35:M-6.5-8q0-6 7-6 7 0 7 7 0 8-7 8-7 0-7-9Z|S:M-7-10q-5-3.5-.5-7.5Q-1-20.5 5-18q5.5 3 3 8-8-2.5-15 0Z|C.9:M-7-13q7-2.5 15 .5M-3-18q-1 2-.5 3|
    E:-2.2 -7.4 5 1.05 -1|C1.2:M1-7Q4.5-4.5 1-4|C2.2:M1-3.5Q-2-4.5-5-1M1-3.5q4-1 6.5 2`,
  ringerhead: `Sblue:M-3-14.5Q-11.5-16-12-7q0 5 2 9 1.5-4 2-7.5.5-4 4-3Z|Sblue:M-8.5 3Q-6.5-2-7-8q.5-8 8.5-8Q9-14.5 8.5-6 8-1 9.5 2.5 0 6-8.5 3Z|
    S1clay.22:M-4-6.5q0-6 6-6.5 5 1 5 7Q6.5.5 2 .5q-5.5-1-6-7Z|E:-.6 -8.2 4.8 .98 1|C.9:M2.5-8Q4-6.5 2-6|C1.1:M-6-11Q-6.5-5-6 1m1.5 1Q-2 3.5 1 3.5`,
  childhead: `Sclay.22:M-6-7q0-6 6.5-6 6 .5 5.5 6.5Q6 .5.5.5-5.5-.5-6-7Z|S1.1ochre:M-7-4.5q-2-8 3.5-9L-4-16-.5-14.5l2-2.5L3-14.5q6 1.5 4 9L5-10 2.5-9 1-10.5-1.5-9l-2-.5L-5-5Z|E:-1.6 -5.8 4.6 .98 1`,
  personhead: `Sclay.22:M-5.5-8q0-5 6-5 6 0 5.5 6Q6 0 .5 0-5 0-5.5-8Z|S1.1:M-4.5-6.5q0-4 6-4.5 4.5 0 5 3 1.5-7-6-7.5Q-7.5-16-8-8-8-3-10 2.5-4 5 .5 3.5 5 4.5 7.5 2 7-.5 6.5-3q-3 4-6 4Q-4-.5-4.5-6.5Z|C:M-6-8q0 6-1.5 9.5M-4-1q0 2-1 3.5M-2-14q-2.5 1-3.5 4|E:-1.4 -6.4 5 .95 -1|C.9:M1.5-6.5Q3.5-4 1-4`,
};
/** One feeling each: haughty, shifty, shouting, gleeful, worried. Praying faces go without. */
const MOOD: Record<Praying, string> = {
  king: `C1.5:M-5-11.4q2.4-1.6 4.6.2m2.8-1.6q2.4-1.6 4.2.2|C:M-.4-2.8q1.6-.8 3 .2`,
  miller: `C1.5:M-4.8-10.2l4.2.6m2.2-.8Q4-11.8 6-10.4`,
  ringer: `T1.3:M-2.8-10.8Q-1-12.4 1-11.4m2.6 0q1.4-.8 2.8.6|S.9red:M.2-4.4q2.6-1 5.2-.2Q5.6-.4 3-.2.4-.6.2-4.4Z`,
  child: `S.8red:M-1.6-2.8Q1-2 4.2-3.2q-.4 3-3 3Q-1-.6-1.6-2.8Z`,
  person: `C1.2:M.4-10q-2.8.2-4.2 2M2-10q2.4.2 3.6 1.8|C1.1:M-.4-1.2q1.4-1.6 3-.2`,
};

// ---------- figures: ground between the feet at (0,0) ----------
/** What is behind the head, where the head sits, and what is in front of it. */
const Bodies: Record<Who, [string, P?, string?]> = {
  king: [`Ushoe:-4 0 1 0 3 0 1 0|Sred:M-7-23q-3 11-6.5 21 4.5 2 8 .5Q-1 .5 3-1.5q5 1.5 9-1Q10-12 7-23Z|C1.4:M-6-9Q-7.5-6-9.5-2.5M-2-9Q-3-5-3-2M4-9Q5.5-6 5-2.5|
    S:M-7.5-23.5q7.5 3.5 15 0Q12.5-18 12-11 6-7.5.5-8.5-7-7.5-12-11.5q0-7 4.5-12Z|C2.2:M-9.5-17.5L-10-14m3 0l-.5 3.5m-2.5-2v2M7-14l1 3.5m1.5-7L10-14M3.5-11.5L4-9m-7-2v2|
    P2:M12.5-.5V-27|S1.2gold:M12.5-25q-6-.5-5.5-7.5 3 1 3-1.5 1-2.5 2.5-5 2 2.5 2.5 5 0 2.5 3 1.5 0 7-5.5 7.5Z|Uhand:12.4 -14`, [0, -22]],
  miller: [`P4:M-3.5-8L-4-1M4-8v7|Ushoe:-4 0 1 0 4 0 1 0|Sblue.7:M-6-20q-6.5 7-3.5 14.5Q0-3.5 10-5.5 12.5-13 6.5-20Z|S:M-3.5-18.5Q-7.5-11-6-3 1-1.5 8.5-3.5q1-7.5-3.5-15Z|C1:M-6.5-11.5Q1-9 9-11.5m-11 3q-1 3-.5 5M3.5-8q1 2.5.5 4.5|
    Ssand:M-5-33.5L-8-37l-2.5 3q-7 4-5.5 13 1.5 5.5 8 4.5 5.5-1 5-7.5 0-6-2-9.5Z|T1.7:M-10.5-33.5q3-1 5.5 1|H1:-14.4 -22 4.4 4 3 1.6 -3.4|
    S1.1blue.7:M6-19.5q6.5 3.5 6 8-2.5 3-7 2l-.5-3q3 0 3-1l-3-2Z|S1.1blue.7:M-5.5-18.5l-4-2 2-3 5 3.5Z|Uhand:4.4 -10.8 1 0 -9.4 -22 1 0`, [1.4, -18.4]],
  ringer: [`L4.6red:M-3-11L-4.5-1m8-10L5-1|Ushoe:-4.8 0 1 0 4.6 0 1 0|Sochre:M-6-21Q-7-14-9-8q4 1.5 7 .5Q2-6 8.5-8 7.5-14 6-21Z|T1.8:M-7-13.5q7 2 14 0|C:M-3.5-11q-.5 2-1 3.5M3-11Q4-9 4-7.5|
    S1.1ochre:M-6-20q-5.5 4-4 9.5h3Q-7-14-3.5-16Z|Uhand:-8.4 -9.8`, [-1, -20], `Uhandbell:12.2 -28.6 1 -18|S1.1ochre:M3.5-18q4-2 6-9.5L13-27Q12-16 5-13.5Z|Uhand:11.4 -28.8`],
  child: [`P2.6:M-2.5-6v5m5-5v5|Ushoe:-2.8 0 1 0 2.6 0 1 0|S1.1red:M-3-13.5q-4.5 1-6.5-3.5L-12-15.5q2 7 8 6.5Z|Uhand:-11 -17.6 1.05|Sred:M-3.5-13.5Q-5-8-7-4.5q6 2 13.5 0Q5-9 4-13.5Z|C:M-2-8.5Q-2.5-6-3.5-4M2-8.5L2.5-4|
    P1.8:M8-.5L10.5-14|S1.1ochre:M8.5-13Q8-19 11-21.5l.5-2 1.5 2q3 2.5 3.5 6l-2 1.5q-1.5-2-2 1Z|C1.4:M9.5-21l-2 1M9-18.5l-2.5 1m2 1.5l-2 1|D:13 -18.6 .9|S1red:M3-13q4 .5 6.5 2l-1 2.5q-4 0-6-1.5Z|Uhand:9.4 -9.6`, [-1, -12]],
  person: [`Ushoe:-3 0 1 0 3 0 1 0|Sclay.8:M-5.5-21Q-7-12-11-2-6-.5-2-1.5 3 0 9.5-2 7.5-12 6-21Z|C1.3:M-5-10Q-6-6-8-2.5M-.5-11q-1 5-.5 9m5-9Q5.5-6 6-2.5|T1.5:M-7-13.5q7 2 13.5-.5|
    P1.4:M7-8q-.5-7.5 3.5-8 4.5.5 4 8|Ssand:M5.5-9q5 1.5 10.5 0-.5 5.5-2 6.5-4 1-6.5 0Q5.5-5 5.5-9Z|T.9:M6-6q4.5 1 9 0M8.5-8.5l1 6m2.5-6v6|S1.1clay.8:M4.5-20q6 3 7 6L9-12.5q-3.5-1-6-3Z|Uhand:10.8 -13.6`, [0, -20]],
  sheep: [`P2.6:M-7.5-6L-8 0m5-6l.5 6M4-6L3.5 0M8-6l.5 6|S:M-12.5-13q-2-4 2-5 1-3.5 5-2 3-3 6.5 0 4-2.5 6.5 1 4.5 1 3 5.5 2.5 4-1 6-2 4-6 2Q.5-3-2.5-5q-4 2-6-1-5-1-4-7Z|
    T1.2:M-9-14q1.5-2.5 3.5-.5m1-2q2-2 3.5 0m-5 7q2-2 3.5 0m1-2q2-2.5 4 0M1-7.5Q2.5-9 4-7|
    B:M6.5-18.5q-3.5 0-4.5 3 2.5 1 4.5-.5 0 5.5 3 7 4 .5 4.5-2.5 0-3-1-5 2.5 0 3-2.5-2.5-1.5-4.5 0-2.5-1-5 .5Z|S1:M5.5-18.5q-1-3 2.5-3.5 2-1.5 4 .5 2.5 1 .5 3.5-3.5 1.5-7-.5Z|E:8.3 -14.6 4 .8 -1|C.8leaf:M10.5-10.5Q12-10 13-11`],
  wolf: [`P3:M-9-9q2 4-.5 9M8-9L9.5 0|Sslate:M-10.5-15q-4.5-3-6 4-2 5 1.5 9.5 1.5-4 3.5-6Q-10-10-8.5-11Z|
    Sslate:M-11-14q2-4 6-3.5l.5-2.5 3 1.5L.5-21 3-19.5l2.5-2L8-17 9-9Q8-6 7-4L6.5 0h-4l1-7Q-2-7.5-5-8.5-7-5-5.5 0h-4q-1.5-5-1-8-1.5-3-.5-6Z|H1.1:-7 -15.6 1.4 5 6 2.3 -.2|
    Sslate:M4-17l1.5-9 3 3.5 3-3 .5 5q3.5 2 7 3L18-15l-5.5 1 4 3Q13-9.5 9-11q-4.5-1-5-6Z|Bred:M9.5-14l8-1-1 4q-4 0-7-3Z|Bleaf:M11.5-14.5L13-12l1-2.5 1 2 1-2Z|T1.1:M9-14q4 .5 9.5-1|D:18.2 -17 1.4|E:10.4 -18.4 0 1 1|C1.4:M7.5-22L13-20`],
  demon: [`P3.4:M-3-9q-6 5-9 0-2.5-5 .5-9|P1.4green:M-3-9q-6 5-9 0-2.5-5 .5-9|S1.1green:M-14-17.5l2.5-6 3 5.5q-2.5-1-5.5.5Z|
    Sgreen:M-5.5-12Q-10-8.5-7-5.5l-1.5 4h4l1-4q2-2 4-4.5Z|Sgreen:M0-11Q2.5-7.5 5.5-6l-1 4.5h4l.5-5Q8-10 5-12Z|B:M-10 0l1.5-3.5H-4L-3 0H-6L-7-1.5-7.5 0Zm11 0L4-3.5H8.5l2 3.5h-3L7-1.5 6 0Z|H1.1:-6 -10 -.6 3.4 3 1.7 .4 3 -10 1.4 3 2 2 .3|
    Sbright:M-5-21q-3 7-1 11 6 3 12.5-.5Q8-15 5-21Z|Bgreen:M-5-19q-2 5 0 8.5 1.5.5 2.5 1Q-4.5-14-3-19Z|T:M-1-13q2 1 5 0M-.5-15.5Q1-15 3-15.5|
    S1.1green:M-5-20q-6.5 2.5-4.5 7.5l4 2L-4-13-7-14.5q.5-1.5 3.5-2Z|Uclaw:-4 -11.6|Uquill:13.4 -20.6 .95 16|S1.1green:M4-20.5q5 2.5 7-2L14-21q-1.5 7.5-9.5 6Z|Uclaw:13 -21.8|
    S1.1sand:M-5.5-28q-5-4-2-11 1.5 5.5 6 8Z|S1.1sand:M1.5-31q4-3 3-10Q10-35 6-27.5Z|C.9:M-8.5-34l2-.5m-1 3l2-1M7-36.5L5.5-37M7-33L5-34|
    S1green:M-6.5-24.5l-6.5-4 2.5 7 5 1Zm12-4l5-4L10-22 5.5-21Z|Sbright:M-7-25.5q.5-6 7-6 7 0 7 5.5 0 4-2.5 7l-3 4.5L-2-18q-5-3-5-7.5Z|Bgreen:M-6.5-26q.5-3 2-4-1 6 2.5 11-4.5-2.5-4.5-7Z|
    Bleaf:M-5-25.5q2.5-2 5 .5-2.5 1.5-5-.5ZM2-25q2-2.5 4.5-.5-2 2-4.5.5Z|D:-1.6 -25.1 1.15 5 -25.4 1.1|C1.7:M-6-28L.5-25.5m6.5-3l-5 3|C1.1:M1-25q2 2.5 0 2.5|C1.1:M-1-20.5L-5-22|S.9:M-3-21q5 .5 9-3-.5 6-4 6-3.5-.5-5-3Z|P.7:M.5-20.5v2m2.5-3v3`],
};
/** Those who hold something out stand a little to the left, so that all of it is centred. */
const LEAN: Partial<Record<Who, number>> = { king: -2, ringer: -2.4, demon: -1.4, person: -1.6, wolf: -1.4, child: -2 };
export const Figure = ({ who }: { who: Who }) => { const [t, h, over] = Bodies[who]; return <G x={LEAN[who] ?? 0}><Ink t={t} />
  {h && who in MOOD && <G x={h[0]} y={h[1]}><Ink t={`U${who}head:0 0|${MOOD[who as Praying]}`} /></G>}{over && <Ink t={over} />}</G>; };
export const CROWN_AT: Record<Who, [number, number]> = { king: [-1.8, -35], miller: [1.6, -35], ringer: [-2.4, -34.6], child: [-2.6, -25.4], person: [-1.6, -34], sheep: [9, -20.6], wolf: [6.6, -23], demon: [-1.4, -30] };

// ---------- in prayer ----------
const ROBE: Record<Praying, [string, number, string]> = {
  king: ['red', -15, `S:M-5-16.5q-5.5 5-6 10Q-3-4 6.5-7q1-5-1-9.5Z|C1.9:M-8-10.5L-8.5-7m4-2v3m8-4L4-7M-.5-8.5V-6`],
  miller: ['blue.7', -13.6, `S:M-1-12Q-2.5-5-2-1 4 0 9-1.5 9.5-5 5.5-8v-5Z|C1.2:M-1.5-8.5L-8-9.5M1.5-6Q1-3.5 1.5-1.5`],
  ringer: ['ochre', -14, `T1.7:M-8-7.5Q-1-5 6.5-8`], child: ['red', -11, 'C:M-6-6L-7-3'], person: ['clay.8', -14.4, `T1.4:M-8-7.5Q-1-5 6.5-8`],
};
export const Kneeling = ({ who }: { who: Praying }) => { const [f, y, extra] = ROBE[who], small = who === 'child'; return <g>
  <G s={small ? 0.86 : 1}><Ink t={`B:M-13.5 0q-1-4 1-5.5L-7-4V0Z|S${f}:M-4.5-16.5q-5 4.5-6 15.5Q-2 1 9.5-.5q1-4-3.5-7.5l-.5-8.5Z|C1.3:M-5.5-9Q-7-5-7.5-1.5m6.5-6q-2 3-2.5 6M4.5-7Q2-4.5 1-1.5|${extra}`} /></G>
  <G y={y} r={6}><Ink t={`U${who}head:0 0`} shut /></G>
  <G x={small ? -1 : 0} y={small ? 2.6 : 0}><Ink t={`S1.1clay.22:M8.5-10.5Q8-16 11-20.5 14-16 13-10Z|C:M11-19q-1 4 0 8|S1.15${f}:M-3.5-12.5Q-1-9 3-9l4.5-3.5 6 1.5Q12-6 5-5-3-4.5-5.5-9.5Z`} /></G></g>; };
export const KNEELING_CROWN_AT: Record<Praying, [number, number]> = { king: [1.4, -28], miller: [1.2, -30], ringer: [1.6, -28.6], child: [0.8, -24], person: [1, -28.4] };

// ---------- small things and margins ----------
export const Crown = () => <Ink t={`S1.2gold:M-6.8-.4Q0 1.4 6.8-.4 7-5 8.4-8.6L4-5.4.2-10.4l-4 5-4.6-3Q-7-4.6-6.8-.4Z|T.9:M-6.4-2.8Q0-1 6.4-2.8|O.9red:-8.2 -9 1.4 .2 -11 1.4 8.2 -9.2 1.4`} />;
export const Grave = () => <><G r={9} y={-2}><Ink t="S1.1slate.6:M-1.4 0l.2-5.4-3.4.2.2-2.8h3.2l.2-3.4 2.6-.2v3.4l3.2-.2v2.8H1.6V0Z" /></G>
  <Ink t="S1.1clay.6:M-5.8 0Q-4.6-3.6-.6-3.8 4-4 6 0Z" /></>;

export const MarginDemon = ({ awake }: { awake: boolean }) => { const [g, b, h] = awake ? ['green', 'bright', 'sand'] : ['leaf', 'leaf', 'leaf']; return <g><Ink t={`
  P3.8:M17-3q6.5 3 3 8-4 4-1.5 6|P1.6${g}:M17-3q6.5 3 3 8-4 4-1.5 6|S1.1${g}:M15.5 10.5l3 5 4-5q-3.5-1-7 0Z|
  S${g}:M-4-1Q2-13 11-15.5q10.5.5 11.5 15Z|C1.4:M10-1q0-8 7-8.5|H1.2:16 -13.6 1.6 4.4 3 2.2 2.4|${awake ? '' : 'P1.4:M7-14.5l1-3 2 2L12-18l1.5 2.5L16-17v3|'}
  S1.2${h}:M-11.5-20.5Q-18-26-13.5-34q1 7 7.5 10.5Z|S1.2${h}:M-3-23.5Q2.5-27 1.5-35q7 7 1 14.5Z|C1:M-15-28.5l2.5-.5m-1 3.5l2-1M5-29.5L2.5-30m2 4L2-27|` + (awake
  ? `Uquill:13.6 -10 1 20|S1.15${g}:M-13.5-15l-10-5.5 4 10 7 1Zm16-6l7-5-2 9.5-6 1.5Z|`
  : `S1.15:M-13-17.5q-8-.5-9.5 9 5.5 1 10-3Zm15-6q8 .5 9 10-5.5 0-9.5-4Z|C1:M-15-14.5q-3.5 1-5 4m24.5-4Q8-13.5 9-10|`) + `
  S${b}:M-14.5-17q0-4.5 3-6.5Q-9-25-5-25q3.5 0 6 1.5 3 2 3 6.5Q4-11-.5-6.5L-4.5-2-9-6q-5-4.5-5.5-11Z|` + (awake
  ? `Bgreen:M-14-16q.5-6 4-7.5Q-12-14-7-5q-7-4-7-11Z|Bleaf:M-12.5-17q3-3 7 .5-4 1.5-7-.5Zm10 .5q3-3.5 6-1-3 2.5-6 1Z|T1.2:M-12.5-17q3.5 2.5 7 .5m3 0q3 2 6-1|D:-7.4 -16.8 1.4 1.5 -17.1 1.4|C2.3:M-14-21l9 4m9-5l-7 4.5|
    C1.5:M-4.5-16.5Q-.5-12-5-12|C1.5:M-4-8.5q-3.5.5-6.5-2|S1:M-5-9q5-.5 8-5Q3-7.5-1.5-7-4-7-5-9Z|P.8:M-2-9v2M.5-10.5V-7|C1.2:M2.5-15.5Q4-15 4-13.5`
  : `T1.7:M-13-16.5q3.5 3 6.5.5m3.5-.5q3 3 6-.5|C1.5:M-5-16q3.5 4.5-.5 4|T1.5:M-10-9q6 3 11.5-1.5|C1:M1-11.5q1.5.5 1.5 2`) + `|
  S1.15${g}:M-16-3Q-4-5.5 8-5q5 0 5.5 2.5Q13 0 8 0L-12 .5Z|S1.15${b}:M7-5.5q5-3 8.5 0 1 2-1 4.5l-1 4.5L12 0 10 3.5 8.5 0 7-1.5Z|
  S1.15${g}:M9.5-2.5Q4-4.5-4-3.5q-8 1-11 0L-15.5 1Q-4 3 6.5 2 10 .5 9.5-2.5Z|S1.15${b}:M-14-5q-5-1.5-8 1.5-2 3-.5 7.5l2-3L-19 6l2-5 1.5 4.5L-14 1Z`} /></g>; };

export const Snail = () => <Ink t={`P3:M1-6L-9-27|P1ochre:M1-6L-9-27|S1slate:M-11.5-26l1-6L-7-27.5Z|S1.15red:M-8.5-27Q-4-30 0-27q3 1.5 7 0L3.5-23.5l2 4q-4.5 1-7.5-1-2-1-4-.5Z|
  Ssand:M-14 0q3-3.5 9-3.5L4-4Q7.5-5 7.5-9q0-5 3.5-5 4 1 3.5 6Q14-.5 7-.5-2 .5-14 0Z|P2.8:M9.5-13L8-18.5M12-13l2.5-4.5|O1:7.6 -19.4 2.1 15 -18.8 2|D:8.4 -19.3 1.1 15.8 -18.7 1.1|C1.2:M11.5-7Q13-6.5 14-8|
  Sclay.85:M-12-9.5q0-9 9-9 8.5 1 8.5 9Q4.5-3-3-3q-8.5 0-9-6.5Z|C1.8:M-10-5q-.5-11 8-10.5 5 1 4.5 6Q1.5-5.5-3-6-6.5-7-5.5-10.5q2-2.5 4-.5.5 1.5-1 2`} />;
export const Rabbit = () => <Ink t={`S1:M-11.5-3Q-15-4-14-7q2.5-1.5 4 1.5Z|Sochre.4:M-10.5 0q-2-9 4-13l7-1Q4-8 2.5-.5-4 1-10.5 0Z|S1.1ochre.4:M-8.5 0q-1.5-6.5 4-7.5 5 1 4 5L5-2q1.5 1.5.5 2Z|H1:-8.6 -9.6 1.6 2.6 3 1.8 -1.2|
  S1.1ochre.4:M-5.5-19.5Q-13-24-12.5-31q6 1 10 10Zm0 .5Q-5.5-28-2-33q4.5 4.5 3 12.5Z|C1.6clay:M-10.5-28.5Q-8-24-5-21.5M-1.5-30Q-2-25-1-21.5|Sochre.4:M-6-17q0-5 5.5-5Q5-21.5 5-17 4-12.5-.5-12.5q-5 0-5.5-4.5Z|E:0 -18 0 1.1 1|
  S1.25gold:M4-16.5q7 2 7.5-6.5L9-27.5q5.5-2 10.5 2.5l-3 3.5Q16-10 4-13Z|P1.8red:M12.5-21.5l3.5 1|T1.1:M10-26.5q4.5 0 8 3|C1.3:M13.5-30.5L13-34m4.5 4.5l2-3m1 6l3-1|S1.1ochre.4:M-1-12.5q5 3.5 9 0l1.5 2q-5 5-11 1.5Z`} />;

export const WaxSeal = ({ gold }: { gold: boolean }) => { const f = gold ? 'gold' : 'red'; return <g>
  {gold && Array.from({ length: 14 }, (_, i) => <G r={i * 360 / 14 + 5}><Ink t={`S1.2${i % 2 ? 'gold' : 'ochre'}:M-3.6-15L${i % 2 ? '.3-20.8' : '-.2-22'}L3.6-15Z`} /></G>)}
  <Ink t={`S1.7${f}:${gold ? oval(0, 0, 16.4, 16.4, 0.4) : oval(0, 0, 20.6, 20.6, 0.8)}`} />
  <G s={gold ? 0.8 : 1}><Ink t={`Bink.28:${oval(0, 0, 14.4)}|P1.3:${oval(0, 0, 14.6)}|T1.6leaf.6:M-17.6-3q1.2-9 9.6-13.2`} /></G><G s={gold ? 0.86 : 1.08}><Ink t={`S1.1${f}:M-4-4.6q-5-2.8-2.6-8 1.2 4.2 5.6 6Zm2.4 0q4.2-2 4.2-6.4 3.8 5-1 8.6Z|S1${f}:M-5-1.6L-11-4-8.4 1.4l3.8.2Zm10-3.4L11-4.4 9 1.2l-4.2.4Z|S1.2${f}:M-6-1.6Q-5.6-7 0-7.2 6-7 6.2-1.6 6 2.4 3 5L.4 10.4-3 5.2Q-6 2.4-6-1.6Z|C1.7:M-5-2.6L-.8-.4M5.4-3L1.4-.4|T1.6:M-3 3.6q3.6 2 7-1|C1.1:M.4-1Q1.8 1.6 0 1.6`} /></G></g>; };

const LEAVES = [`M-3.5 5.5q1-4 3.5-3.5Q1-1 4 .5 4 3 6.5 3.5 8 6 5 7.5 3 11 .5 8.5q-4 .5-4-3Z|C1:M-2 4L4 6M1 5L3 2.5`, `M-2 .5q6.5 0 8.5 9-9-.5-8.5-9Z`, `M-1 1Q-5 2.5-3.5 5.5q1.5 1 3 0-.5 4 2.5 4 3-.5 2-4 2.5.5 3-2Q7 .5 3 1Z|C1:M1 1.5L1.5 7`];
export const Vine = ({ length }: { length: number }) => {
  const n = Math.max(3, Math.round(length / 27)), s = length / n, col = ['red', 'blue', 'gold'];
  return <g><Cut d={'M0 7' + Array.from({ length: n }, (_, i) => `q${s / 2} ${i % 2 ? 7 : -7} ${s} 0`).join('')} w={1.6} e="P" />{Array.from({ length: n }, (_, i) => { const u = i % 2 ? -1 : 1; return <g transform={`translate(${(i + 0.42) * s} ${7 - 3.4 * u}) scale(1 ${u})`}>
    <Ink t={`S1${col[(i + (i / 3 | 0)) % 3]}:${LEAVES[i % 3]}|C1.2:M7 0q3.5 0 4-3.5|O.9${col[(i + 2) % 3]}:11 ${u > 0 ? -1.4 : -1.6} 1.5`} /></g>; })}</g>;
};

// ---------- places: 104 by 80, ground at y=80 ----------
/** Each building in two layers with room for fire between them, and what only stands there on a quiet day. */
const Whole: Record<PlaceKind, [string, string, string?]> = {
  keep: [`P1.4:M46 6V-2|S1gold:M46.5-1.5Q52-3 58 .5L53 2l4 2.5Q51 4 46.5 5Z|Sclay:M28 30Q38 17 46 4q9 13 19 26Z|H1.2:41 14 3 1 2 5 0 37 20 3 1 3 5.4 0 51 12 7 12 3 1.4 3.6`,
    `Sslate.55:M62 80V48H60V41h6v4h5V41h6v4h5V41l5 .5V49H84.5L86 80Z|K1:74 63 5 67 71 5|H1:84 52 -6 4 5 .2 5|B:M72 58q0-5 2.5-5.5Q77 53 77 58Z|
    Sslate.55:M30 80l1-42H62l2 42Z|Sslate.55:M27 38.5L26.5 25H33v5h6V25h7v5h6V25h7v5h3V25l5 .5L66.5 38Q46 40 27 38.5Z|
    H1:62.6 41 -9 5 7 .2 5.2|K1:33.4 46 6 35 57 5 33 67 5 43 35 5|B:M44.5 54V45q2.5-4 5 0v9Z|Sink:M39 80V69q0-8 7.5-8.5Q55 61 55 69V80Z|P1.2ochre:M43.5 65V80M47 63V80m4-15V80M40 70H54M40 75H54`],
  mill: [`P2.6:M23 59L4 79|P1.6:M12.5 69.5l5 3.5M17 65l5 3.5M8 74l5 3.5|L5ochre:M41 58L25 80M44 58L62 80|L6.4ochre:M43 56V80|P2.4:M30 74H57|
    Sochre.7:M20 61l2-31 33-1 4 31q-19 3-39 1Z|C1.2:M39 33L38 60m8-22V60m7-18l1 17M25 53v7m6-7v7|S1ink:M25 55l.5-9.5 8-.5V55Z|P1.2ochre:M29.5 45V55|
    Sclay:M16.5 33Q28 23 36 11q12 9 25 20.5l-6 2-19-15L22 35Z|S1ochre.7:M22 34.5l14-16L54 33Z`, `L6ochre:M55 38H68|Usails:67 38 1 27`],
  belfry: [`Bfaint.2:M32 48V22H72V48Z|Ubell:52 23.4|Sochre:M27 49l.5-28h6V49ZM71 49l-.5-28h6L77 49Z|P2.4:M34 31l6-7m30 7l-6-7|
    P1.6:M52 3V-6M48.5-3h7|Sclay:M18 24.5Q38 17 52 1 66 17 86 24.5q-34 4-68 0Z|H1.2:47 12 3 1 2 5 0 40 18 3 1 3 6 0 31 23 3 .5 6 6.6 0 56 9 11 11 3 1.8 3.4`,
    `Ssand:M28 80l2-29H74l2 29Z|H1:74 55 -9 5 6 .3 4.4|K1:33 58 6 60 60 5 32 70 6|Sochre:M22 52.5v-5H82v5Z|Sclay:M44.5 80V69q.5-7 7.5-7.5 7 .5 7.5 7.5V80Z|C:M52 63V79|Ssand:M82 80V72.5h20V80Z`, `Ucat:90 72.6`],
  chapel: [`S:M50 80V50H90l1 30Z|H1:90 53 -7 4 6 0 4.6|K1:53 73 5 66 75 5|Uwindow:60 71 1 0 76 71 1 0|
    Sblue.65:M34 26l48 1q6 12 13 24-21 3-41 1.5Z|H1.2:44 32 2 4 6 7 .1 50 40 2 4 6 7 .1 56 47 1.6 3.4 5 7 0`,
    `S:M14 80l1.5-30L34 27 53.5 50 54 80Z|Sclay:M9.5 52.5L34 20 59 51.5l-4.5 3L34 28.5 14 55Z|S1.15gold:M32.5 22l.5-9H27.5V9H33V3h4V9h5.5v4H37v9Z|
    Sink:M22 80l.5-20q1.5-11.5 12-15 10.5 4 12 15V80Z|S1:M27 80l.5-10.5h14L42 80Z|S.8red:M26 71V67.5H43V71Z|P1.9gold:M34.5 67V57m-3 3.5H38|P1.5leaf:M29 67V63m11 4V63|Bflame:M29 63q-1.5-2 0-4 1.5 2 0 4Zm11 0q-1.5-2 0-4 2 2 0 4Z|K1:16 60 4 15.6 71 4 48 66 4`],
  square: [`Sslate.3:${oval(52, 60, 26, 6.4)}|B:${oval(52, 60.4, 21, 4.2)}|L5.4ochre:M34 61L33 20M70 61l1-42|P1.3:M52 32V42|C1.4:M46 45q6-9 12 0|Sochre:M45 44H59L57 56H47Z|C1.2:M46 48q6 2 12 0|
    L4.8clay:M29 32l48-1|P1.6:M49 29.5l1.5 5m1.5-5l1.5 5m1.5-5l1.5 5|P2.4:M77 31h7v8h5|Sochre:M26 22l.5-5.5L78 15l.5 5.5Z`,
    `Sslate.5:M26 60q2 6.5 26 7 24-.5 26-7L76.5 78Q68 81.5 52 81.5q-16 0-24.5-3.5Z|T1.2:M27 72.5q13 3 25 3 14 0 25-3|C1.1:M36 66v6m14-4.5V74m14-7.5V73M43 75.5V80m15-4v5`, `Ubird:38 13`],
  wood: [`Utree:77 80 -.78 0 31 80 1 0`, `J4.2clay:M4 81Q2 58 17 58q17 2 23 23|J4.2clay:M34 81q8-29 26-24 14 5 16 24|J4.2clay:M66 81q6-26 22-23 14 4 11 23|J3.8clay:M6 68q44-10 92 1|O1.1red:17 57.6 2.5 57 56 2.5 88 58 2.5 39 72 2.3`],
  house: [`Sslate.55:M66 34V13H76l.5 25Z|S1.1slate.55:M64.5 14.5v-4H78v4Z|S:M22 80V46H84V80Z|P2.2:M23 67H83M36 47V80M62 47V80M74 47V80M23 79L35 68|H1:83 50 -6 4 6 0 5|
    Sclay:M42 80V62q6.5-4.5 14 0V80Z|C:M49 62V80|D:53 71 1.1|S1ink:M65 65V57.5h6.5V65Zm-46 0L25 57.5h7.5V65Z|
    Sochre:M12 52Q24 38 31 22q19-5 41-.5Q82 36 93 50.5l-6 3-6-3L74 54l-8-3-8 3.5L49 51l-8 3.5L33 51l-8 3.5-6-3Z|H1.3:34 26 -5 9 7 6 0 27 39 -4 8 9 6.6 0 72 27 7 13 3 2 5|P2:M31 24.5q19-4 41.5.5`, '', `Uwispc:71 10 .7`],
  field: [`T2.2ochre:M4 78q26-9 96-3M2 73q38-9 100-3|L4ochre:M8 58q42-4 89 1M8 66q42-3 89 1|S1.15ochre:M11.5 77L12 51l1-4 3.5 4V77Zm31-1L48 51l2-4 2.5 4V76Zm33 1L86 51l3-4 1.5 4V77Z`, `Usheaf:32 79 1 0 70 80 1.1`, `Ubird:88 44 -1.1`],
};

/** Smoke behind the building, fire between its layers, fire in front. */
const FIRE: Record<PlaceKind, [string, string, string]> = {
  keep: [`Upuff:58 27 1`, `B:M30 30l5-11 4 5 3-11 6 8 4-3 5 12Z|F:39 34 .82 0 74 46 -.5 1`, `F:47 54 -.42 1`],
  mill: [`Upuff:28 22 -.95`, `B:M20 32l7-9 3 3 5-10 6 8-1 10Z|F:32 30 .68 0`, `F:29.4 55 -.36 1`],
  belfry: [`Upuff:70 14 .9`, `B:M24 24l9-6 3 2 6-9 5 6 3 7Z|F:36 24 .66 0 68 22 -.42 1`, `F:52 80 -.56 3`],
  chapel: [`Upuff:76 20 .95`, `B:M56 46l4-10-2-5 8 3 4-7 8 1 2 9 8 5-6 6-12-3Z|F:70 47 .86 2 86 47 -.5 1`, `Bink:M24 80l.5-20q1.5-9.5 10-12.5Q43 51 44.5 60V80Z|F:34.4 80 -.68 0`],
  square: [`Upuff:54 26 1.05`, `F:50 64 .96 0`, `F:33 24 -.48 1 88 81 .5 3`],
  wood: [`Upuff:52 28 1.1`, `F:59 80 1 2 14 80 -.68 1`, `F:86 81 .72 3`],
  house: [`Upuff:50 14 -.95`, `B:M33 38l4-10-2-6 9 3 4-6 7 7 7-5-2 12 4 7-8 4-6-4-8 5Z|F:48 43 .94 0 82 50 -.6 1`, `F:29 65 -.42 3 49 80 .5 1`],
  field: [`Upuff:36 26 1.1`, `F:33 66 1 3`, `F:70 66 -.66 1 52 81 .52 0`],
};

const RUIN = 'Sfaint.8';
const Burnt: Record<PlaceKind, string> = {
  keep: `R:62 80 62 60 68 55 72 61 77 57 79 66 85 64 87 80|${RUIN}:M30 80l1-41-4-1-.5-13H33v5h6V25l6 1 1 10 5 9 3-2 4 12 4 3 2 22Z|B:M46 36l5 9 3-2 4 12 4 3 1 8-7-6-4-8-6-2-3-12Z|
    K1.2leaf:34 42 5 36 53 6 33 64 5 67 73 6|Sink:M39 80V69q0-8 7.5-8.5Q55 61 55 69V80Z|C3.4:M78 78L58 48|Uash:0 0|X:44 76 49 77 72 78 23 78|Uwispa:51 44 .9 0|Uwispc:77 56 -.8 0`,
  mill: `P4:M42 60L24 80M45 60L64 80M31 73H58|P6:M43 80V42|R:21 62 22 46 26 50 29 42 33 48 36 40 40 47 46 38 49 46 54 42 58 61 40 64 21 62|C1.1leaf:M30 55v6m8-5v6m8-8v7|
    P2.8:M65 41l7-29M56 38l26 8M65 41L52 58M65 41l8 21|P1.5:M68.5 25l8 2m-7-7l7 2M71 15l5 1.5M76 25l1.5-8M74 43.5l-2 6M79 45l-1.5 5|D:65 41 3.4|P2:M78 79L99 68M84 80l4-8m2 5l4-9|Uash:0 0|X:30 60 47 60 50 79|Uwispb:36 42 .9 0`,
  belfry: `C5.4:M71 56l3-42|C4.6:M31 56L27 32|C3.4:M74 24L54 13|R:27 80 29.4 54 34 50 39 57 45 53 49 62 55 57 59 61 64 50 70 53 74 48 77 80|K1.2leaf:32 69 6 65 70 6|Sink:M44.5 80V73Q46 70 52 69q7 1 7.5 5v6Z|
    Uash:0 0|Ubell:94 59 .9 24|C1.6:M89 65l-3 5 3 2.5-3 4|X:50 78 26 78 68 78|Uwispa:49 60 1 0|Uwispc:74 14 .8`,
  chapel: `C3.4:M58 62L78 36M66 66L50 34M80 66L90 44|R:50 80 51 62 57 60 58 66 64 64 67 56 72 57 73 66 79 68 82 58 88 56 91 80|
    R:14 80 15 52 22 42 25 44 30 33 36 31 39 38 42 37 46 46 50 48 53 56 54 80|S1:M23 80l.5-19Q25 51 34 48q9 4 11 13V80Z|${RUIN}:M27 80l1-9H41v9Z|K1.1leaf:17 62 4 48 70 4 56 75 5|P3.4:M34 33L29 14m-3.5 7.5l11.5-3|Uash:0 0|X:31 78 37 78 60 78 84 78|Uwispb:69 57 1 0|Uwispa:88 57 -.7`,
  square: `L5.4faint:M34 62L33 38|B:M30 43l1-11 3 5 2-3 .5 12Z|Sslate.3:${oval(52, 61, 26, 6.2)}|B:${oval(52, 61.4, 21.4, 4.4)}|X:44 63.4 53 64 60 63|${RUIN}:M26 61q2 5 14 6l4 4 6-4.5L57 72l5-5q13-1 16-7L76.5 78Q68 81.5 52 81.5q-16 0-24.5-3.5Z|B:M40 67l4 4 6-4.5L57 72l5-5 8-1-8 8-6 3-7-5-5 5-8-7-8-2-1-5q3 3.5 13 4Z|K1.1leaf:31 74 6 66 74 6|
    L5faint:M61 71L97 57|P2.2:M72 66l-2-8 8-3|C2:M97 57l4-3|Uash:0 1 1 0|X:22 79 82 78|Uwispa:55 60 1 0|Uwispc:33 33 .7`,
  wood: `J3.8faint:M4 81Q4 66 14 66q6 1 8 6|J3.8faint:M44 81q2-15 12-16l4 3|J3.8faint:M80 70q8-8 16-2 4 5 3 13|C4:M35 60L46 50M27 58L18 46M73 62l9-8|R:20 81 24 66 24 54 27 47 29 53 32 44 35 52 38 50 37 68 43 81|
    R:62 81 66 72 65 62 68 57 70 61 74 55 76 61 76 72 81 81|C1.2leaf:M29 76q2-6 1-10m5 10L33.5 66M70 77V71|Uash:0 0|X:14 79 47 79 56 78 88 79|Uwispb:32 45 1 0|Uwispa:73 55 -.8 0|Uwispc:96 66 .7`,
  house: `R:66 80 66 19 69 16 70 19 73 12 78 15 77 80|K1.1leaf:67.4 36 5 71 47 4 67.4 58 5 71 68 4|C4.8:M23 80L21 44M37 80l1-30M86 80l1-24|C3.6:M19 61l44 2M24 48L58 76m32-8L62 38|R:40 80 41 66 45 62 49 67 56 61 58 80|Uash:0 0|X:28 78 50 78 62 78 83 78|Uwispb:73 11 .8 0|Uwispa:30 58 .9`,
  field: `T2:M6 74q34-8 93-3|L4.6faint:M14 78L12 54M50 74l3-14M88 78l3-28|C3.4:M11 61L36 74M90 59L64 70|B:M11 58l.5-7L14 55l.5 5ZM88 56l2-9 3 7-1 6Z|R:20 81 25 73 30 67 33 71 36 64 43 71 47 81|R:58 81 63 73 68 69 71 64 76 70 82 75 85 81|C1.2leaf:M28 78l3-4m6 4V75m29 3l3-4m7 4l-1-3|Uash:0 1|C1.6:M50 80l-3-6m5 6l1-7m2 7l3-5|X:32 79 71 79 46 79 92 79|Uwispa:36 64 .9 0|Uwispc:71 64 -.9`,
};

export const Place = ({ kind, state }: { kind: PlaceKind; state: PlaceState }) => {
  const [back, front, calm] = Whole[kind], [smoke, mid, near] = FIRE[kind], side = kind === 'belfry' || kind === 'field' || kind === 'chapel' ? 'Uground:104 0 -1' : 'Uground:0 0';
  if (state === 'burnt') return <Ink t={`T2.2:M1 79.5Q20 81 42 80q24-1 61 .5|${Burnt[kind]}`} />;
  return <g><Ink t={(state === 'burning' ? [smoke, side, back, mid, front, near] : [side, back, front, calm]).filter(Boolean).join('|')} /></g>;
};
