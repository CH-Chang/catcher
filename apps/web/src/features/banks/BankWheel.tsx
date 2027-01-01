import type { Bank } from '@catcher/core';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { BankLogo } from '../../ui/BankLogo';

interface BankWheelProps {
  banks: Bank[];
  index: number;
  onChange: (index: number) => void;
}

const settleTime = 120;
const notchTime = 140;

export function BankWheel({ banks, index, onChange }: BankWheelProps) {
  const wheel = useRef<HTMLDivElement>(null);
  const settling = useRef(0);
  const turnedAt = useRef(0);
  const target = useRef<number | null>(null);

  const itemWidth = () => wheel.current!.firstElementChild!.getBoundingClientRect().width;

  const turnTo = (next: number) => {
    target.current = next;
    onChange(next);
    wheel.current!.scrollTo({ left: next * itemWidth(), behavior: 'smooth' });
  };

  const settle = () => {
    clearTimeout(settling.current);
    settling.current = window.setTimeout(() => {
      if (!wheel.current) return;
      const position = Math.round(wheel.current.scrollLeft / itemWidth());
      if (target.current === null) onChange(position);
      else if (position === target.current) target.current = null;
    }, settleTime);
  };

  useLayoutEffect(() => {
    wheel.current!.scrollLeft = index * itemWidth();
  }, []);

  useEffect(() => {
    const element = wheel.current!;
    const turn = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) >= Math.abs(event.deltaY)) {
        target.current = null;
        return;
      }
      const next = index + Math.sign(event.deltaY);
      if (!banks[next]) return;
      event.preventDefault();
      if (event.timeStamp - turnedAt.current < notchTime) return;
      turnedAt.current = event.timeStamp;
      turnTo(next);
    };
    element.addEventListener('wheel', turn, { passive: false });
    return () => element.removeEventListener('wheel', turn);
  }, [banks, index]);

  return (
    <div className="bank-wheel-frame border-y-2 border-ink">
      <div
        ref={wheel}
        role="radiogroup"
        aria-label="選擇銀行"
        onPointerDown={() => (target.current = null)}
        onScroll={settle}
        className="bank-wheel"
      >
        {banks.map((bank, position) => (
          <label key={bank.id} className="bank-wheel-item">
            <input
              type="radio"
              name="bank"
              className="sr-only"
              checked={position === index}
              onChange={() => turnTo(position)}
            />
            <span className="bank-wheel-face">
              <BankLogo bank={bank} className="size-14 sm:size-16" />
              <span className="whitespace-nowrap">{bank.name}</span>
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
