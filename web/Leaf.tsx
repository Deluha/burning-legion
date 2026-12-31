/**
 * The sealed contract, laid over the village for a moment. If it failed, it burns away from below
 * in the demon's green fire. If it held, it gets its golden seal.
 */
import { useLayoutEffect, useRef } from 'preact/hooks';
import type { Sentence } from '../engine/index.ts';
import { Tongue, WaxSeal } from './art.tsx';

/** In milliseconds. */
const READ = 700;
const BURN = 2200;
const HOLD = 2400;
/** How many flames there are, how far apart they stand at most, and how high the tallest is, in pixels. */
const FLAMES = 48;
const GAP = 17;
const FLAME = 64;

export function Leaf({ contract, holds, onDone }: { contract: readonly Sentence[]; holds: boolean; onDone: () => void }) {
  const leaf = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const fire = useRef<SVGSVGElement>(null);
  const done = useRef(onDone);
  done.current = onDone;

  // An ordinary effect would be cleaned up too late, and one more flame would look for a page that is gone.
  useLayoutEffect(() => {
    if (holds) {
      const timer = setTimeout(() => done.current(), HOLD);
      return () => clearTimeout(timer);
    }
    const [char, ...flames] = Array.from(fire.current!.children) as SVGElement[];
    const begun = performance.now();
    let frame = requestAnimationFrame(function burn(time) {
      // Asked every time, because the screen may be turned while the page burns.
      const { width, height } = leaf.current!.getBoundingClientRect();
      const past = Math.max(0, time - begun);
      const burnt = Math.min(1, Math.max(0, (past - READ) / BURN));
      const edge = (x: number): number =>
        height + FLAME / 2 - burnt * burnt * (3 - 2 * burnt) * (height + 2.5 * FLAME) + ragged(x / width, burnt);
      const points: string[] = [];
      for (let x = 0; x <= width; x += 6) points.push(`${x}px ${edge(x).toFixed(1)}px`);
      points.push(`${width}px ${edge(width).toFixed(1)}px`);
      paper.current!.style.clipPath = `polygon(0 -20px, ${points.join(', ')}, ${width}px -20px)`;
      char!.setAttribute('points', points.join(' ').replaceAll('px', ''));
      flames.forEach((flame, i) => {
        const x = i * Math.max(GAP, width / (FLAMES - 1));
        flame.style.display = x > width + GAP ? 'none' : '';
        if (x > width + GAP) return;
        const tall = 0.75 + 0.3 * Math.sin(past / 90 + i * 2.1) * Math.sin(past / 170 + i);
        flame.setAttribute('transform', `translate(${x} ${(edge(x) + 8).toFixed(1)}) scale(${i % 2 ? 1 : -1} ${tall.toFixed(2)})`);
      });
      if (burnt < 1) frame = requestAnimationFrame(burn);
      else done.current();
    });
    return () => cancelAnimationFrame(frame);
  }, [holds]);

  return (
    <div ref={leaf} class={`leaf ${holds ? 'holds' : 'burns'}`} aria-hidden="true">
      <div ref={paper} class="sheet">
        <p class="sheet-title">The pact</p>
        {contract.length === 0 && <p>This page is empty.</p>}
        {contract.map(({ text }) => <p key={text}>{text}</p>)}
        <svg class="seal" viewBox="-30 -30 60 60"><WaxSeal gold={holds} /></svg>
      </div>
      {!holds && (
        <svg ref={fire} class="fire">
          <polyline class="char" />
          {Array.from({ length: FLAMES }, (_, i) => <g key={i} transform="translate(0 -999)"><Tongue n={i % 4} /></g>)}
        </svg>
      )}
    </div>
  );
}

/** An uneven edge that keeps changing as it climbs, and is the same every time. */
function ragged(x: number, burnt: number): number {
  return 13 * Math.sin(x * 9 + burnt * 7) + 7 * Math.sin(x * 23 - burnt * 11) + 4 * Math.sin(x * 61 + burnt * 5);
}
