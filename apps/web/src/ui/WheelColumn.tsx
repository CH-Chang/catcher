import { useId, useLayoutEffect, useRef, type KeyboardEvent } from 'react';

interface WheelColumnProps {
  label: string;
  unit: string;
  options: number[];
  value: number;
  onChange: (value: number) => void;
}

const itemHeight = 44;
const settleTime = 120;

export function WheelColumn({ label, unit, options, value, onChange }: WheelColumnProps) {
  const id = useId();
  const wheel = useRef<HTMLDivElement>(null);
  const settling = useRef(0);
  const isPlaced = useRef(false);
  const index = options.indexOf(value);

  useLayoutEffect(() => {
    const top = index * itemHeight;
    if (Math.abs(wheel.current!.scrollTop - top) >= 1) {
      wheel.current!.scrollTo({ top, behavior: isPlaced.current ? 'smooth' : 'instant' });
    }
    isPlaced.current = true;
  }, [index]);

  const turnTo = (next: number) => {
    if (next !== index && options[next] !== undefined) onChange(options[next]);
  };

  const settle = () => {
    clearTimeout(settling.current);
    settling.current = window.setTimeout(() => {
      if (wheel.current) turnTo(Math.round(wheel.current.scrollTop / itemHeight));
    }, settleTime);
  };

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
      onScroll={settle}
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
