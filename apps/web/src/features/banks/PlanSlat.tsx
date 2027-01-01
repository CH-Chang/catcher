import { editPlan } from '@catcher/client';
import type { Plan } from '@catcher/core';
import { formatOpening } from '../../ui/format';

export const PlanSlat = ({ plan }: { plan: Plan }) => (
  <li className="slat flex items-center justify-between gap-4 px-4 py-4 sm:px-6">
    <div className="min-w-0 flex-1 sm:grid sm:grid-cols-[10rem_1fr] sm:items-baseline">
      <p className="font-figure text-lg font-semibold opacity-75">{formatOpening(plan.opening)}</p>
      <p className="truncate text-lg font-bold sm:text-xl">
        {plan.name}
        <span className="ml-3 text-sm font-normal opacity-75">已在時刻表</span>
      </p>
    </div>
    <button
      type="button"
      aria-label={`編輯${plan.name}`}
      onClick={() => editPlan(plan)}
      className="press min-h-11 px-4 text-sm font-semibold hover:text-accent"
    >
      編輯
    </button>
  </li>
);
