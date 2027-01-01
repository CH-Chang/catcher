import { useState, type CSSProperties } from 'react';

export interface FlapGroup {
  label: string;
  value: string;
}

export const FlapBoard = ({ groups }: { groups: FlapGroup[] }) => (
  <div
    aria-hidden
    className={`grid gap-x-3 gap-y-4 sm:gap-x-5 lg:gap-x-7 ${groups.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}
  >
    {groups.map(({ label, value }, group) => (
      <div key={label} className={group === groups.length - 1 ? 'flap-group-accent' : ''}>
        <div className="flex gap-1 sm:gap-1.5">
          {[...value].map((character, index) => (
            <FlapTile key={value.length - index} character={character} order={group * 2 + index} />
          ))}
        </div>
        <p className="mt-2 text-sm text-muted">{label}</p>
      </div>
    ))}
  </div>
);

function FlapTile({ character, order }: { character: string; order: number }) {
  const [shown, setShown] = useState({ current: character, previous: '' });
  if (shown.current !== character) setShown({ current: character, previous: shown.current });
  const { current, previous } = shown;
  return (
    <span className="flap-tile" style={{ '--order': order } as CSSProperties}>
      <span className="flap-half flap-top">{current}</span>
      <span className="flap-half flap-bottom">{previous}</span>
      <span key={`fall-${current}`} className="flap-half flap-top flap-fall">
        {previous}
      </span>
      <span key={`land-${current}`} className="flap-half flap-bottom flap-land">
        {current}
      </span>
    </span>
  );
}
