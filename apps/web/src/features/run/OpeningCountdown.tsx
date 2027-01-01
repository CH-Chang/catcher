import { FlapText } from '../../ui/FlapText';
import { formatRemaining, formatTime } from '../../ui/format';
import { useNow } from '../../ui/use-now';
import { useWakeLock } from '../../ui/use-wake-lock';

const finalSeconds = 10_000;

export function OpeningCountdown({ opensAt, clockOffset }: { opensAt: Date; clockOffset: number }) {
  useWakeLock();
  const now = useNow(250);
  const remaining = opensAt.getTime() - clockOffset - now.getTime();
  return (
    <div className="text-center">
      <p className="text-muted">驗證完成，{formatTime(opensAt)} 開放後會立刻送出</p>
      <p
        role="timer"
        aria-label={formatRemaining(remaining)}
        className={`mt-4 text-6xl transition-colors duration-500 ${remaining <= finalSeconds ? 'text-accent' : ''}`}
      >
        <FlapText>{formatRemaining(remaining)}</FlapText>
      </p>
      <p className="mt-5 text-sm text-muted">請保持這個畫面開啟</p>
    </div>
  );
}
