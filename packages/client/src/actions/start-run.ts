import type { Plan } from '@catcher/core';
import { guardRun, openRun, patchRun, requestCode } from '../run-flow';
import { useCatcher, type RunPurpose } from '../store';

export async function startRun(plan: Plan, purpose: RunPurpose = 'register') {
  openRun(plan, purpose);
  if (!useCatcher.getState().identity) return patchRun({ phase: 'identity' });
  await guardRun((signal) => requestCode(signal));
}
