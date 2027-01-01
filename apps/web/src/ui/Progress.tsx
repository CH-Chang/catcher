import { useProgressPhase } from './use-progress-phase';

export function Progress({ active, className = '' }: { active: boolean; className?: string }) {
  const phase = useProgressPhase(active);
  return phase === 'idle' ? null : <div data-phase={phase} aria-hidden className={`progress ${className}`} />;
}
