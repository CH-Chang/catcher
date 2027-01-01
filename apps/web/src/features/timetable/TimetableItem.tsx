import { markRegistered, startRun, usePending, type TimetableRow } from '@catcher/client';
import { ArrowUpRight, Pencil } from 'lucide-react';
import { BankLogo } from '../../ui/BankLogo';
import { DateStamp } from '../../ui/DateStamp';
import { Button, buttonClass, IconButton } from '../../ui/Button';
import { formatDay, formatOpening, formatRemaining, formatTime } from '../../ui/format';

interface TimetableItemProps {
  row: TimetableRow;
  now: Date;
  onEdit: () => void;
}

export function TimetableItem({ row, now, onEdit }: TimetableItemProps) {
  const { plan, bank, status, opensAt, isSoon } = row;
  const canRegister = status === 'open' || (status === 'waiting' && isSoon);
  return (
    <li className="grid grid-cols-[4.5rem_1fr_auto_auto] items-center gap-x-4 gap-y-3 py-4 transition-colors hover:bg-ink/4 sm:grid-cols-[6rem_1fr_auto_auto] lg:grid-cols-[8rem_1fr_11rem_13rem_2.75rem]">
      <Opening row={row} />
      <div className="flex min-w-0 items-center gap-3">
        <BankLogo bank={bank} className="size-10 max-sm:hidden" />
        <div className="min-w-0">
          <p className="truncate font-bold sm:text-lg">{plan.name}</p>
          <p className="truncate text-sm text-muted">
            {bank.name}
            {opensAt && status === 'waiting' && `，${formatRemaining(opensAt.getTime() - now.getTime())}`}
          </p>
        </div>
      </div>
      <p className="text-sm text-muted max-lg:hidden">{formatOpening(plan.opening)}</p>
      {canRegister && (
        <div className="flex justify-end gap-2 max-sm:order-last max-sm:col-span-full max-sm:*:flex-1">
          {bank.assisted ? (
            <Button variant="primary" onClick={() => startRun(plan)}>
              {status === 'open' ? '開始登錄' : '先輸入驗證碼'}
            </Button>
          ) : (
            <OfficialSite row={row} />
          )}
        </div>
      )}
      {row.registeredAt && <DateStamp date={row.registeredAt} className="size-13 justify-self-end lg:col-start-4 max-sm:col-start-3 max-sm:row-start-1" />}
      <IconButton
        aria-label={`編輯${plan.name}`}
        onClick={onEdit}
        className="col-start-4 lg:col-start-5"
      >
        <Pencil size={17} />
      </IconButton>
    </li>
  );
}

function Opening({ row: { status, opensAt } }: { row: TimetableRow }) {
  if (status === 'open') return <span className="text-lg font-bold text-accent">開放中</span>;
  if (!opensAt) return <span className="text-lg text-muted">完成</span>;
  return (
    <time dateTime={opensAt.toISOString()} className={status === 'done' ? 'text-muted' : ''}>
      <span className="block font-figure text-2xl leading-tight font-bold">{formatTime(opensAt)}</span>
      <span className="text-sm text-muted tabular-nums">{formatDay(opensAt)}</span>
    </time>
  );
}

function OfficialSite({ row: { plan, bank, status } }: { row: TimetableRow }) {
  const busy = usePending(`mark-registered:${plan.id}`);
  return (
    <>
      <a href={bank.registrationUrl} target="_blank" rel="noreferrer" className={buttonClass()}>
        前往登錄
        <ArrowUpRight size={16} aria-hidden />
      </a>
      {status === 'open' && (
        <Button variant="quiet" busy={busy} onClick={() => markRegistered(plan)}>
          已登錄
        </Button>
      )}
    </>
  );
}
