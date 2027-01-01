import type { CSSProperties } from 'react';

const slips = [
  { x: 5, size: 34, time: 58, start: 8, sway: 50 },
  { x: 21, size: 24, time: 74, start: 52, sway: -40 },
  { x: 38, size: 40, time: 66, start: 30, sway: 50 },
  { x: 56, size: 26, time: 80, start: 66, sway: -60 },
  { x: 72, size: 36, time: 62, start: 18, sway: 50 },
  { x: 90, size: 28, time: 70, start: 42, sway: -50 },
];

export const DriftingSlips = () => (
  <div aria-hidden className="drift pointer-events-none fixed inset-0 -z-10 overflow-hidden">
    {slips.map(({ x, size, time, start, sway }) => (
      <span
        key={x}
        className="drift-path"
        style={{ left: `${x}%`, '--size': `${size}px`, '--time': `${time}s`, '--start': `${-start}s`, '--sway': `${sway}px` } as CSSProperties}
      >
        <span className="drift-slip" />
      </span>
    ))}
  </div>
);
