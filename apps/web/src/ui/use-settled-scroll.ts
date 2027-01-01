import { useLayoutEffect, useRef } from 'react';

const settleTime = 120;

export function useSettledScroll(readPosition: () => number, onSettle: (position: number) => void) {
  const timer = useRef(0);
  const target = useRef<number | null>(null);
  const settle = useRef(() => {});

  useLayoutEffect(() => {
    settle.current = () => {
      const position = readPosition();
      if (target.current === null) onSettle(position);
      else if (position === target.current) target.current = null;
    };
  });

  useLayoutEffect(() => () => clearTimeout(timer.current), []);

  return {
    aim: (position: number) => {
      target.current = position;
    },
    release: () => {
      target.current = null;
    },
    onScroll: () => {
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => settle.current(), settleTime);
    },
  };
}
