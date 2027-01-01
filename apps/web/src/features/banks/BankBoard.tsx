import { browseCampaigns, editPlan, useCatcher } from '@catcher/client';
import type { Bank } from '@catcher/core';
import { ArrowUpRight, ListChecks, Plus } from 'lucide-react';
import { Button, buttonClass } from '../../ui/Button';
import { CampaignBrowser } from '../run/CampaignBrowser';
import { RunView } from '../run/RunView';
import { PlanSlat, PresetSlat } from './CampaignSlat';

export function BankBoard({ bank }: { bank: Bank }) {
  const plans = useCatcher((state) => state.plans).filter(({ bankId }) => bankId === bank.id);
  const presets = bank.presets?.filter(({ name }) => !plans.some((plan) => plan.name === name)) ?? [];
  return (
    <section aria-label={`${bank.name}的活動`} className="mt-8">
      <div className="enter mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">{bank.name}</h2>
          <p className="mt-0.5 text-sm text-muted">{bank.assisted ? '可以在這裡查詢並登錄' : '時間到提醒你，到官方頁面登錄'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={bank.registrationUrl} target="_blank" rel="noreferrer" className={buttonClass('quiet')}>
            官方頁面
            <ArrowUpRight size={16} aria-hidden />
          </a>
          <Button onClick={() => editPlan(undefined, bank.id)}>
            <Plus size={18} aria-hidden />
            自訂活動
          </Button>
        </div>
      </div>
      <ul className="flip-list grid gap-1.5">
        {plans.map((plan) => (
          <PlanSlat key={plan.id} plan={plan} />
        ))}
        {presets.map((preset) => (
          <PresetSlat key={preset.name} bankId={bank.id} preset={preset} />
        ))}
        {!bank.assisted && plans.length + presets.length === 0 && (
          <li className="bg-ink/5 px-4 py-6 sm:px-6">
            <p className="text-lg font-bold">還沒有加入活動</p>
            <p className="mt-1 text-muted">這家銀行還不能在這裡查詢。到官方頁面找到活動後，用「自訂活動」加進時刻表。</p>
          </li>
        )}
      </ul>
      {bank.assisted && <LiveCampaigns bank={bank} />}
    </section>
  );
}

function LiveCampaigns({ bank }: { bank: Bank }) {
  const run = useCatcher((state) => (state.run?.isInline ? state.run : null));
  const campaigns = useCatcher((state) => state.catalogs[bank.id]);
  const isBusy = run !== null && run.phase !== 'browsing';
  return (
    <div className="mt-8 border-t-2 border-ink pt-5">
      {isBusy && (
        <div className="mx-auto max-w-lg">
          <RunView run={run} bank={bank} />
        </div>
      )}
      {!isBusy && campaigns && <CampaignBrowser bankId={bank.id} campaigns={campaigns} canSubmit={run !== null} />}
      {!run && (
        <div className="enter mt-2 flex flex-wrap items-center justify-between gap-4">
          <p className="text-muted">{campaigns ? '要登錄或更新清單，需要再輸入一次驗證碼。' : '輸入銀行的驗證碼，就能列出你目前可以登錄的活動。'}</p>
          <Button variant={campaigns ? 'secondary' : 'primary'} onClick={() => browseCampaigns(bank)}>
            <ListChecks size={18} aria-hidden />
            {campaigns ? '重新查詢' : '查詢目前的活動'}
          </Button>
        </div>
      )}
    </div>
  );
}
