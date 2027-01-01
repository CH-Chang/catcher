import { cancelRun, refreshCode, startRun, useCatcher, type Run, type RunPhase } from '@catcher/client';
import type { Bank } from '@catcher/core';
import { ArrowUpRight } from 'lucide-react';
import { Button, buttonClass } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { IdentityForm } from '../profile/IdentityForm';
import { BankWait } from './BankWait';
import { CampaignBrowser } from './CampaignBrowser';
import { CampaignChoice } from './CampaignChoice';
import { CodeForm } from './CodeForm';
import { OpeningCountdown } from './OpeningCountdown';
import { RunResult } from './RunResult';
import { RunSteps } from './RunSteps';

export function RunDialog() {
  const run = useCatcher((state) => state.run);
  const bank = useCatcher((state) => state.banks.find(({ id }) => id === run?.plan.bankId));
  return (
    <Dialog open={run !== null} title={run?.plan.name ?? ''} onClose={cancelRun}>
      {run && bank && (
        <>
          <RunSteps run={run} />
          <div key={viewOf(run.phase)} className="enter grid min-h-64 content-center">
            <RunView run={run} bank={bank} />
          </div>
        </>
      )}
    </Dialog>
  );
}

const waitingPhases: ReadonlySet<RunPhase> = new Set(['connecting', 'verifying', 'listing', 'submitting']);

const viewOf = (phase: RunPhase) => (waitingPhases.has(phase) ? 'bank' : phase);

function RunView({ run, bank }: { run: Run; bank: Bank }) {
  switch (run.phase) {
    case 'identity':
      return <IdentityForm submitLabel="儲存並繼續" onSaved={() => startRun(run.plan, run.purpose)} />;
    case 'code':
      return <CodeForm challenge={run.challenge!} message={run.message} />;
    case 'browsing':
      return <CampaignBrowser campaigns={run.campaigns} />;
    case 'waiting':
      return <OpeningCountdown opensAt={run.opensAt!} clockOffset={run.clockOffset} />;
    case 'choosing':
      return <CampaignChoice campaigns={run.campaigns} filter={run.plan.filter} />;
    case 'done':
      return <RunResult run={run} bank={bank} />;
    case 'failed':
      return (
        <div role="alert">
          <h3 className="text-xl font-bold">{run.purpose === 'browse' ? '這次沒有查到活動' : '這次沒有登錄成功'}</h3>
          <p className="mt-2 leading-relaxed text-muted">{run.message}，可以重新開始，或直接到銀行網站。</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button variant="primary" onClick={refreshCode}>
              重新開始
            </Button>
            <a href={bank.registrationUrl} target="_blank" rel="noreferrer" className={buttonClass()}>
              前往{bank.name}
              <ArrowUpRight size={16} aria-hidden />
            </a>
          </div>
        </div>
      );
    default:
      return <BankWait key={run.phase} phase={run.phase} attempt={run.attempt} bankName={bank.name} />;
  }
}
