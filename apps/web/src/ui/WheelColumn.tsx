import { useId, useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { useSettledScroll } from './use-settled-scroll';

interface WheelColumnProps {
  label: string;
  unit: string;
  options: number[];
  value: number;
  onChange: (value: number) => void;
}

const itemHeight = 44;

export function WheelColumn({ label, unit, options, value, onChange }: WheelColumnProps) {
  const id = useId();
  const wheel = useRef<HTMLDivElement>(null);
  const isPlaced = useRef(false);
  const index = options.indexOf(value);

  const turnTo = (next: number) => {
    if (next !== index && options[next] !== undefined) onChange(options[next]);
  };

  const { aim, release, onScroll } = useSettledScroll(() => Math.round(wheel.current!.scrollTop / itemHeight), turnTo);

  useLayoutEffect(() => {
    const top = index * itemHeight;
    if (Math.abs(wheel.current!.scrollTop - top) >= 1) {
      aim(index);
      wheel.current!.scrollTo({ top, behavior: isPlaced.current ? 'smooth' : 'instant' });
    }
    isPlaced.current = true;
  }, [index]);

  const onKeyDown = (event: KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowDown: index + 1,
      ArrowUp: index - 1,
      PageDown: Math.min(index + 10, options.length - 1),
      PageUp: Math.max(index - 10, 0),
      Home: 0,
      End: options.length - 1,
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    turnTo(moves[event.key]);
  };

  return (
    <div
      ref={wheel}
      role="listbox"
      tabIndex={0}
      aria-label={label}
      aria-activedescendant={`${id}-${value}`}
      onPointerDown={release}
      onWheel={release}
      onScroll={onScroll}
      onKeyDown={onKeyDown}
      className="wheel-column"
    >
      {options.map((option, position) => (
        <div
          key={option}
          id={`${id}-${option}`}
          role="option"
          aria-selected={option === value}
          onClick={() => turnTo(position)}
          className="wheel-option"
        >
          {option}
          <span className="ml-1 text-sm font-normal">{unit}</span>
        </div>
      ))}
    </div>
  );
}
