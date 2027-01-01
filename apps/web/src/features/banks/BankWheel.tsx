import { tick } from '@catcher/client';
import type { Bank } from '@catcher/core';
import { Bell } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { BankLogo } from '../../ui/BankLogo';
import { useSettledScroll } from '../../ui/use-settled-scroll';

interface BankWheelProps {
  banks: Bank[];
  index: number;
  onChange: (index: number) => void;
}

const notch = 120;

export function BankWheel({ banks, index, onChange }: BankWheelProps) {
  const wheel = useRef<HTMLDivElement>(null);
  const current = useRef(index);
  const turned = useRef(0);
  const passed = useRef(index);

  const itemWidth = () => wheel.current!.firstElementChild!.getBoundingClientRect().width;

  const select = (next: number) => {
    current.current = next;
    onChange(next);
  };

  const readPosition = () => Math.round(wheel.current!.scrollLeft / itemWidth());

  const { aim, release, onScroll } = useSettledScroll(readPosition, select);

  const turn = () => {
    const position = readPosition();
    if (position !== passed.current) tick();
    passed.current = position;
    onScroll();
  };

  const turnTo = (next: number) => {
    aim(next);
    select(next);
    wheel.current!.scrollTo({ left: next * itemWidth(), behavior: 'smooth' });
  };

  useLayoutEffect(() => {
    wheel.current!.scrollLeft = index * itemWidth();
  }, []);

  useEffect(() => {
    const element = wheel.current!;
    const turnByWheel = (event: WheelEvent & { wheelDeltaY?: number }) => {
      if (Math.abs(event.deltaX) >= Math.abs(event.deltaY)) {
        release();
        return;
      }
      const distance = event.wheelDeltaY ?? -Math.sign(event.deltaY) * notch;
      if (!banks[current.current + Math.sign(distance)]) {
        turned.current = 0;
        return;
      }
      event.preventDefault();
      if (distance * turned.current < 0) turned.current = 0;
      turned.current += distance;
      const notches = Math.trunc(turned.current / notch);
      if (!notches) return;
      turned.current -= notches * notch;
      turnTo(Math.min(Math.max(current.current + notches, 0), banks.length - 1));
    };
    element.addEventListener('wheel', turnByWheel, { passive: false });
    return () => element.removeEventListener('wheel', turnByWheel);
  }, [banks]);

  return (
    <div className="bank-wheel-frame border-y-2 border-ink">
      <div
        ref={wheel}
        role="radiogroup"
        aria-label="選擇銀行"
        onPointerDown={release}
        onScroll={turn}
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
              <span className="relative">
                <BankLogo bank={bank} className="size-14 sm:size-16" />
                {!bank.assisted && (
                  <span className="absolute -right-2 -bottom-2 grid size-6 place-items-center rounded-full bg-ink text-canvas ring-2 ring-canvas">
                    <Bell size={12} aria-hidden />
                  </span>
                )}
              </span>
              <span className="whitespace-nowrap">{bank.name}</span>
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
