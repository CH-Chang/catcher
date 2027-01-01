import type { RunPhase } from '@catcher/client';
import { useEffect, useState } from 'react';
import { Progress } from '../../ui/Progress';

interface BankWaitProps {
  phase: RunPhase;
  attempt: number;
  bankName: string;
}

const slowAfter = 4_000;

const titles: Partial<Record<RunPhase, string>> = {
  connecting: '正在取得驗證碼',
  verifying: '正在確認身分',
  listing: '正在讀取活動',
  submitting: '正在送出登錄',
};

export function BankWait({ phase, attempt, bankName }: BankWaitProps) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), slowAfter);
    return () => clearTimeout(timer);
  }, []);
  const note =
    attempt > 1 ? `${bankName}正在塞車，第 ${attempt} 次嘗試` : slow ? `${bankName}回應比較慢，連線還在` : `正在等待${bankName}回應`;
  return (
    <div role="status">
      <h3 className="text-xl font-bold">{titles[phase]}</h3>
      <p key={note} className="enter mt-1.5 text-muted">
        {note}
      </p>
      <Progress key={attempt} active className="mt-6 h-1.5!" />
    </div>
  );
}
