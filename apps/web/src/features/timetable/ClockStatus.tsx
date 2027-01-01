import { syncClock, useCatcher, usePending } from '@catcher/client';
import { RefreshCw } from 'lucide-react';
import { formatLocalTime, formatSeconds } from '../../ui/format';

const taipeiOffset = -480;

const describe = (accuracy: number) => `已對時，誤差 ${Math.max(0.01, accuracy / 1_000).toFixed(2)} 秒內`;

export function ClockStatus({ now }: { now: Date }) {
  const { clock, method } = useCatcher();
  const syncing = usePending('sync-clock');
  const isAway = now.getTimezoneOffset() !== taipeiOffset;
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 border-t border-line pt-2 text-sm text-muted">
      <p>
        台北時間 <span className="font-semibold text-ink">{formatSeconds(now)}</span> GMT+8
        {isAway && `，你的時區 ${formatLocalTime(now)}`}
      </p>
      {method?.type === 'device' ? (
        <p className="flex min-h-11 items-center">使用這台裝置的時間</p>
      ) : (
        <button type="button" disabled={syncing} onClick={syncClock} className="press inline-flex min-h-11 items-center gap-2 hover:text-ink">
          <RefreshCw size={14} aria-hidden className={syncing ? 'animate-spin' : ''} />
          {syncing ? '對時中' : clock.accuracy === null ? '尚未對時' : describe(clock.accuracy)}
        </button>
      )}
    </div>
  );
}
