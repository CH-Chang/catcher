import { useCatcher } from '@catcher/client';
import type { Outcome, RegistrationRecord } from '@catcher/core';
import { PageTitle } from '../../app/PageTitle';
import { BankLogo } from '../../ui/BankLogo';
import { formatDay, formatMonth, formatTime } from '../../ui/format';

const outcomes: Record<Outcome, { label: string; className: string }> = {
  registered: { label: '已登錄', className: 'text-accent' },
  full: { label: '已額滿', className: 'text-danger' },
  unconfirmed: { label: '待確認', className: 'text-muted' },
};

export function RecordsPage() {
  const records = useCatcher((state) => state.records);
  const months = Object.entries(Object.groupBy(records, ({ createdAt }) => formatMonth(new Date(createdAt))));
  return (
    <>
      <PageTitle>紀錄</PageTitle>
      {months.length === 0 && <p className="enter border-t-2 border-ink py-8 text-muted">完成登錄後，結果會列在這裡。</p>}
      <div className="grid gap-10">
        {months.map(([month, items = []]) => (
          <section key={month} aria-label={month}>
            <h2 className="border-b-2 border-ink pb-2 font-bold">{month}</h2>
            <ul className="scroll-reveal divide-y divide-line border-b border-line">
              {items.map((record) => (
                <RecordItem key={record.id} record={record} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

function RecordItem({ record: { bankId, campaignName, createdAt, outcome } }: { record: RegistrationRecord }) {
  const bank = useCatcher((state) => state.banks.find(({ id }) => id === bankId));
  const date = new Date(createdAt);
  return (
    <li className="flex items-center gap-3 py-4">
      {bank && <BankLogo bank={bank} />}
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{campaignName}</p>
        <p className="text-sm text-muted tabular-nums">
          {bank?.name} {formatDay(date)} {formatTime(date)}
        </p>
      </div>
      <span className={`text-sm font-semibold ${outcomes[outcome].className}`}>{outcomes[outcome].label}</span>
    </li>
  );
}
