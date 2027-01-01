import type { Plan } from '@catcher/core';
import { guardRun, openRun, patchRun, requestCode } from '../run-flow';
import { useCatcher } from '../store';

export async function startRun(plan: Plan) {
  openRun(plan);
  if (!useCatcher.getState().identity) return patchRun({ phase: 'identity' });
  await guardRun((signal) => requestCode(signal));
}
