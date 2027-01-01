import { useCatcher } from '@catcher/client';
import { useMemo } from 'react';

const taipeiOffset = 8 * 3_600;
const ticks = Array.from({ length: 60 }, (_, index) => index);
const hands = [
  { period: 43_200, d: 'M50 54V27', className: 'stroke-ink stroke-[3]' },
  { period: 3_600, d: 'M50 55V14', className: 'stroke-ink stroke-2' },
  { period: 60, d: 'M50 60V9', className: 'stroke-accent stroke-1' },
];

export function Clock({ className = '' }: { className?: string }) {
  const offset = useCatcher((state) => state.clock.offset);
  const startedAt = useMemo(() => (Date.now() + offset) / 1_000 + taipeiOffset, [offset]);
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={`fill-none ${className}`}>
      {ticks.map((tick) => (
        <path
          key={tick}
          d={tick % 5 ? 'M50 1V3.5' : 'M50 1V7'}
          transform={`rotate(${tick * 6} 50 50)`}
          className={tick % 5 ? 'stroke-ink/35 stroke-[0.6]' : 'stroke-ink stroke-[1.2]'}
        />
      ))}
      {hands.map(({ period, d, className: style }) => (
        <path
          key={`${period}:${offset}`}
          d={d}
          className={`hand ${style}`}
          style={{ animationDuration: `${period}s`, animationDelay: `${-(startedAt % period)}s` }}
        />
      ))}
      <circle cx="50" cy="50" r="2" className="fill-accent" />
    </svg>
  );
}
