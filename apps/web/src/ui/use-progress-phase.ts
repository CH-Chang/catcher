import { useEffect, useState } from 'react';

const finishTime = 420;

export function useProgressPhase(active: boolean, delay = 160) {
  const [phase, setPhase] = useState<'idle' | 'running' | 'done'>('idle');
  useEffect(() => {
    if (!active) setPhase((current) => (current === 'running' ? 'done' : current));
    const timer = setTimeout(() => setPhase(active ? 'running' : 'idle'), active ? delay : finishTime);
    return () => clearTimeout(timer);
  }, [active, delay]);
  return phase;
}
