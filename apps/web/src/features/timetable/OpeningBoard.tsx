import type { TimetableRow } from '@catcher/client';
import { BankLogo } from '../../ui/BankLogo';
import { Clock } from '../../ui/Clock';
import { FlapBoard } from '../../ui/FlapBoard';
import { formatClock, formatCountdown, formatDay, formatTime } from '../../ui/format';
import { ClockStatus } from './ClockStatus';

const findNext = (rows: TimetableRow[]) =>
  rows
    .flatMap((row) => {
      const at = row.closesAt ?? row.opensAt;
      return at ? [{ ...row, at, isClosing: row.closesAt !== null }] : [];
    })
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .at(0);

export function OpeningBoard({ rows, now }: { rows: TimetableRow[]; now: Date }) {
  const next = findNext(rows);
  const groups = next ? formatCountdown(next.at.getTime() - now.getTime()) : formatClock(now);
  const spoken = groups.map(({ label, value }) => `${Number(value)} ${label}`).join(' ');
  return (
    <section aria-label={next ? (next.isClosing ? '即將截止' : '下一個開放') : '現在時刻'} className="enter mb-10 sm:mb-14">
      <div className="mb-4 flex min-h-14 items-center justify-between gap-4 sm:mb-6">
        {next ? (
          <div className="flex min-w-0 items-center gap-3">
            <BankLogo bank={next.bank} className="size-11" />
            <div className="min-w-0">
              <p className="truncate text-lg font-bold sm:text-xl">{next.plan.name}</p>
              <p className="text-sm text-muted">
                {next.bank.name}{' '}
                {next.isClosing ? (
                  <span className="font-semibold text-accent">今天 24:00 截止</span>
                ) : (
                  `${formatDay(next.at)} ${formatTime(next.at)} 開放`
                )}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-lg font-bold sm:text-xl">現在時刻</p>
        )}
        <Clock className="size-14 shrink-0 sm:size-16" />
      </div>
      <div role="timer" aria-label={next ? `還有 ${spoken}` : spoken}>
        <FlapBoard groups={groups} />
      </div>
      <ClockStatus now={now} />
    </section>
  );
}
