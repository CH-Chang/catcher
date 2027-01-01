import { editPlan, savePlan, useCatcher, usePending } from '@catcher/client';
import type { Bank, PlanPreset } from '@catcher/core';
import { ArrowUpRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { BankLogo } from '../../ui/BankLogo';
import { Button, IconButton } from '../../ui/Button';
import { formatOpening } from '../../ui/format';

export function BankDirectory() {
  const { banks, plans } = useCatcher();
  const isRelevant = (bank: Bank) => Boolean(bank.presets) || plans.some(({ bankId }) => bankId === bank.id);
  const sorted = [...banks.filter(isRelevant), ...banks.filter((bank) => !isRelevant(bank))];
  return (
    <section aria-label="各家銀行" className="mt-12 sm:mt-16">
      <h2 className="border-b-2 border-ink pb-2 font-bold">各家銀行</h2>
      <ul className="scroll-reveal grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {sorted.map((bank) => (
          <BankEntry key={bank.id} bank={bank} />
        ))}
      </ul>
    </section>
  );
}

function BankEntry({ bank }: { bank: Bank }) {
  const plans = useCatcher((state) => state.plans);
  const added = plans.filter(({ bankId }) => bankId === bank.id);
  const presets = bank.presets?.filter(({ name }) => !added.some((plan) => plan.name === name)) ?? [];
  return (
    <li className="border-b border-line py-4">
      <div className="flex items-center gap-3">
        <BankLogo bank={bank} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{bank.name}</p>
          <p className="text-sm text-muted">
            {bank.assisted ? '協助登錄' : '提醒登錄'}
            {added.length > 0 && `，已加入 ${added.length} 個`}
          </p>
        </div>
        <a
          href={bank.registrationUrl}
          target="_blank"
          rel="noreferrer"
          aria-label={`${bank.name}官方頁面`}
          className="press grid size-11 shrink-0 place-items-center text-muted hover:bg-sunken hover:text-ink"
        >
          <ArrowUpRight size={18} />
        </a>
        <IconButton aria-label={`新增${bank.name}的活動`} onClick={() => editPlan(undefined, bank.id)}>
          <Plus size={18} />
        </IconButton>
      </div>
      {presets.map((preset) => (
        <PresetEntry key={preset.name} bank={bank} preset={preset} />
      ))}
    </li>
  );
}

function PresetEntry({ bank, preset }: { bank: Bank; preset: PlanPreset }) {
  const saving = usePending('save-plan');
  const [adding, setAdding] = useState(false);
  const add = async () => {
    setAdding(true);
    await savePlan({ ...preset, bankId: bank.id, remindMinutes: 5 });
    setAdding(false);
  };
  return (
    <div className="mt-3 flex items-center justify-between gap-3 bg-ink/5 py-2 pr-2 pl-3">
      <div className="min-w-0">
        <p className="truncate font-semibold">{preset.name}</p>
        <p className="text-sm text-muted">{formatOpening(preset.opening)}</p>
      </div>
      <Button variant="primary" busy={saving && adding} onClick={add} aria-label={`加入${preset.name}`}>
        加入
      </Button>
    </div>
  );
}
