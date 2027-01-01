import { createTimetable, editPlan, useCatcher } from '@catcher/client';
import type { PlanStatus } from '@catcher/core';
import { Plus } from 'lucide-react';
import { PageTitle } from '../../app/PageTitle';
import { Button } from '../../ui/Button';
import { Clock } from '../../ui/Clock';
import { useNow } from '../../ui/use-now';
import { PlanEditor } from '../plan-editor/PlanEditor';
import { NextOpening } from './NextOpening';
import { TimetableItem } from './TimetableItem';

const sections: { status: PlanStatus; title: string }[] = [
  { status: 'open', title: '現在可以登錄' },
  { status: 'waiting', title: '等待開放' },
  { status: 'done', title: '這期已登錄' },
];

export function TimetablePage() {
  const { plans, banks, records } = useCatcher();
  const now = useNow();
  const rows = createTimetable(plans, banks, records, now);
  return (
    <>
      <PageTitle
        action={
          plans.length > 0 && (
            <Button variant="primary" onClick={() => editPlan()}>
              <Plus size={18} aria-hidden />
              新增活動
            </Button>
          )
        }
      >
        時刻表
      </PageTitle>
      {plans.length === 0 && (
        <div className="enter border-t-2 border-ink pt-8">
          <Clock className="mb-8 size-28" />
          <h2 className="text-lg font-bold">還沒有要登錄的活動</h2>
          <p className="mt-2 max-w-md leading-relaxed text-muted">
            加入活動和開放時間，快開放時會提醒你。不確定活動名稱也可以選擇全部登錄。
          </p>
          <Button variant="primary" onClick={() => editPlan()} className="mt-6">
            <Plus size={18} aria-hidden />
            新增活動
          </Button>
        </div>
      )}
      <NextOpening rows={rows} now={now} />
      <div className="grid gap-9">
        {sections.map(({ status, title }) => {
          const items = rows.filter((row) => row.status === status);
          return (
            items.length > 0 && (
              <section key={status} aria-label={title}>
                <h2 className="border-b-2 border-ink pb-2 font-bold">
                  {title} <span className="ml-1 text-muted tabular-nums">{items.length}</span>
                </h2>
                <ul className="stagger divide-y divide-line border-b border-line">
                  {items.map((row) => (
                    <TimetableItem key={row.plan.id} row={row} now={now} onEdit={() => editPlan(row.plan)} />
                  ))}
                </ul>
              </section>
            )
          );
        })}
      </div>
      <PlanEditor />
    </>
  );
}
