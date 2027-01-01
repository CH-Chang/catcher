import type { TimetableRow } from '@catcher/client';
import { Clock } from '../../ui/Clock';
import { FlapText } from '../../ui/FlapText';
import { formatCountdown, formatDay, formatTime } from '../../ui/format';

export function NextOpening({ rows, now }: { rows: TimetableRow[]; now: Date }) {
  const next = rows
    .filter(({ opensAt }) => opensAt !== null)
    .reduce<TimetableRow | null>((first, row) => (first && first.opensAt! <= row.opensAt! ? first : row), null);
  if (!next) return null;
  const { days, clock } = formatCountdown(next.opensAt!.getTime() - now.getTime());
  return (
    <section aria-label="下一個開放" className="enter mb-9 flex items-center justify-between gap-4 border-t-2 border-ink pt-5">
      <div className="min-w-0">
        <p className="text-sm text-muted">下一個開放</p>
        <p role="timer" aria-label={`還有 ${days} 天 ${clock}`} className="mt-2 text-4xl sm:text-5xl">
          {days > 0 && (
            <span className="mr-3 inline-flex items-baseline">
              <FlapText>{String(days)}</FlapText>
              <span className="ml-1 text-sm">天</span>
            </span>
          )}
          <FlapText>{clock}</FlapText>
        </p>
        <p className="mt-3 truncate font-bold">{next.plan.name}</p>
        <p className="text-sm text-muted">
          {next.bank.name} {formatDay(next.opensAt!)} {formatTime(next.opensAt!)}
        </p>
      </div>
      <Clock className="size-24 shrink-0 sm:size-36" />
    </section>
  );
}
