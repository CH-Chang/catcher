import { editPlan, savePlan, usePending } from '@catcher/client';
import type { Opening, Plan, PlanPreset } from '@catcher/core';
import { useState, type ReactNode } from 'react';
import { Button } from '../../ui/Button';
import { formatOpening } from '../../ui/format';

export const PlanSlat = ({ plan }: { plan: Plan }) => (
  <Slat name={plan.name} opening={plan.opening} note="已在時刻表">
    <button type="button" aria-label={`編輯${plan.name}`} onClick={() => editPlan(plan)} className="press min-h-11 px-4 text-sm font-semibold hover:text-accent">
      編輯
    </button>
  </Slat>
);

export function PresetSlat({ bankId, preset }: { bankId: string; preset: PlanPreset }) {
  const saving = usePending('save-plan');
  const [adding, setAdding] = useState(false);
  const add = async () => {
    setAdding(true);
    await savePlan({ ...preset, bankId, remindMinutes: 5 });
    setAdding(false);
  };
  return (
    <Slat name={preset.name} opening={preset.opening}>
      <Button busy={saving && adding} onClick={add} aria-label={`加入${preset.name}`} className="bg-(--accent)! text-on-accent hover:brightness-110">
        加入
      </Button>
    </Slat>
  );
}

const Slat = ({ name, opening, note, children }: { name: string; opening: Opening; note?: string; children: ReactNode }) => (
  <li className="slat flex items-center justify-between gap-4 px-4 py-4 sm:px-6">
    <div className="min-w-0 flex-1 sm:grid sm:grid-cols-[10rem_1fr] sm:items-baseline">
      <p className="font-figure text-lg font-semibold opacity-75">{formatOpening(opening)}</p>
      <p className="truncate text-lg font-bold sm:text-xl">
        {name}
        {note && <span className="ml-3 text-sm font-normal opacity-75">{note}</span>}
      </p>
    </div>
    {children}
  </li>
);
