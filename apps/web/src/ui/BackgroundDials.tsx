const ticks = Array.from({ length: 60 }, (_, index) => index * 6);

export const BackgroundDials = () => (
  <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
    <Dial className="dial-large" />
    <Dial className="dial-small" />
  </div>
);

const Dial = ({ className }: { className: string }) => (
  <svg viewBox="0 0 400 400" className={`dial fill-none ${className}`}>
    {ticks.map((angle) => (
      <path
        key={angle}
        d={angle % 30 ? 'M200 2V10' : 'M200 2V20'}
        transform={`rotate(${angle} 200 200)`}
        className={angle ? 'stroke-ink/12' : 'stroke-accent/60 stroke-2'}
      />
    ))}
  </svg>
);
