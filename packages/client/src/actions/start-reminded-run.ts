import { useCatcher } from '../store';
import { startRun } from './start-run';

function start(planId: string) {
  const { plans, banks } = useCatcher.getState();
  const plan = plans.find(({ id }) => id === planId);
  if (plan && banks.some(({ id, assisted }) => id === plan.bankId && assisted)) void startRun(plan);
}

export function startRemindedRun(planId: string) {
  if (useCatcher.getState().status === 'signed-in') return start(planId);
  const stop = useCatcher.subscribe(({ status }) => {
    if (status !== 'signed-in') return;
    stop();
    start(planId);
  });
}
