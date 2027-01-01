import { formatRemaining, formatTime } from '../../ui/format';
import { useNow } from '../../ui/use-now';

export function OpeningCountdown({ opensAt }: { opensAt: Date }) {
  const now = useNow(250);
  return (
    <div className="text-center">
      <p className="text-muted">驗證完成，{formatTime(opensAt)} 開放後會立刻送出</p>
      <p role="timer" className="mt-2 text-6xl font-bold tracking-tight tabular-nums">
        {formatRemaining(opensAt.getTime() - now.getTime())}
      </p>
      <p className="mt-4 text-sm text-muted">請保持這個畫面開啟</p>
    </div>
  );
}
