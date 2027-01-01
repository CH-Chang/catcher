import { markRegistered, startRun, usePending, type TimetableRow } from '@catcher/client';
import { ArrowUpRight, Pencil } from 'lucide-react';
import { BankLogo } from '../../ui/BankLogo';
import { Button, buttonClass, IconButton } from '../../ui/Button';
import { formatDay, formatRemaining, formatTime } from '../../ui/format';

interface TimetableItemProps {
  row: TimetableRow;
  now: Date;
  onEdit: () => void;
}

const isSoon = ({ plan, opensAt }: TimetableRow, now: Date) =>
  opensAt !== null && opensAt.getTime() - now.getTime() <= plan.remindMinutes * 60_000;

export function TimetableItem({ row, now, onEdit }: TimetableItemProps) {
  const { plan, bank, status, opensAt } = row;
  const canRegister = status === 'open' || (status === 'waiting' && isSoon(row, now));
  return (
    <li className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-x-4 gap-y-3 py-4 sm:grid-cols-[7rem_1fr_auto_auto]">
      <Opening row={row} />
      <div className="flex min-w-0 items-center gap-3">
        <BankLogo bank={bank} className="size-10 max-sm:hidden" />
        <div className="min-w-0">
          <p className="truncate font-semibold">{plan.name}</p>
          <p className="truncate text-sm text-muted">
            {bank.name}
            {opensAt && status !== 'done' && `，${formatRemaining(opensAt.getTime() - now.getTime())}`}
          </p>
        </div>
      </div>
      {canRegister && (
        <div className="flex gap-2 max-sm:order-last max-sm:col-span-full max-sm:*:flex-1">
          {bank.assisted ? (
            <Button variant="primary" onClick={() => startRun(plan)}>
              {status === 'open' ? '開始登錄' : '先輸入驗證碼'}
            </Button>
          ) : (
            <OfficialSite row={row} />
          )}
        </div>
      )}
      <IconButton
        aria-label={`編輯${plan.name}`}
        onClick={onEdit}
        className="sm:col-start-4"
      >
        <Pencil size={17} />
      </IconButton>
    </li>
  );
}

function Opening({ row: { status, opensAt } }: { row: TimetableRow }) {
  if (status === 'open') return <span className="text-2xl font-bold text-accent">開放中</span>;
  if (!opensAt) return <span className="text-2xl font-bold text-muted">完成</span>;
  return (
    <time dateTime={opensAt.toISOString()} className={status === 'done' ? 'text-muted' : ''}>
      <span className="block text-2xl leading-tight font-bold tabular-nums">{formatTime(opensAt)}</span>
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
