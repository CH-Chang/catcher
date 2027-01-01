import { cancelRun, useCatcher } from '@catcher/client';
import { Dialog } from '../../ui/Dialog';
import { RunView } from './RunView';

export function RunDialog() {
  const run = useCatcher((state) => (state.run?.isInline ? null : state.run));
  const bank = useCatcher((state) => state.banks.find(({ id }) => id === run?.plan.bankId));
  return (
    <Dialog open={run !== null} title={run?.plan.name ?? ''} onClose={cancelRun}>
      {run && bank && <RunView run={run} bank={bank} />}
    </Dialog>
  );
}
