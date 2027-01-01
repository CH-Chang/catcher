import type { Run, RunPhase } from '@catcher/client';

const steps = {
  register: ['連線', '驗證', '登錄', '完成'],
  browse: ['連線', '驗證', '挑選', '完成'],
};

const positions: Record<RunPhase, number> = {
  identity: 0,
  connecting: 0,
  code: 1,
  verifying: 1,
  browsing: 2,
  waiting: 2,
  listing: 2,
  choosing: 2,
  submitting: 2,
  done: 4,
  failed: 0,
};

export function RunSteps({ run: { phase, purpose } }: { run: Run }) {
  const position = positions[phase];
  return (
    <ol className="mb-6 grid grid-cols-4 gap-1.5 text-sm">
      {steps[purpose].map((step, index) => (
        <li key={step} aria-current={index === position ? 'step' : undefined}>
          <span className="block h-1 overflow-hidden rounded-full bg-sunken">
            <span
              className="block h-full origin-left bg-accent transition-transform duration-600 ease-glide"
              style={{ transform: `scaleX(${index < position ? 1 : index === position ? 0.5 : 0})` }}
            />
          </span>
          <span className={`mt-1.5 block transition-colors ${index <= position ? 'font-semibold' : 'text-muted'}`}>{step}</span>
        </li>
      ))}
    </ol>
  );
}
