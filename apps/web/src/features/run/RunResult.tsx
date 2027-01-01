import { cancelRun, type Run } from '@catcher/client';
import type { Bank, Outcome } from '@catcher/core';
import { ArrowUpRight } from 'lucide-react';
import { DateStamp } from '../../ui/DateStamp';
import { Button, buttonClass } from '../../ui/Button';

const results: Record<Outcome, { title: string; note: string }> = {
  registered: { title: '登錄完成', note: '銀行已收到以下活動的登錄。' },
  full: { title: '活動已額滿', note: '銀行回覆名額已滿，下次開放前會再提醒你。' },
  unconfirmed: { title: '已送出，請確認結果', note: '銀行沒有明確回覆成功，建議到官方網站查詢登錄紀錄。' },
};

export function RunResult({ run: { outcome, submitted }, bank }: { run: Run; bank: Bank }) {
  const { title, note } = outcome
    ? results[outcome]
    : { title: '部分活動登錄完成', note: '銀行對每個活動的回覆不同，結果標在名稱旁邊。' };
  return (
    <div role="status">
      {outcome === 'registered' && <DateStamp date={new Date()} className="mb-5 size-24" />}
      <h3 className="text-xl font-bold">{title}</h3>
      <p className="mt-1.5 leading-relaxed text-muted">{note}</p>
      <ul className="stagger mt-4 divide-y divide-line border-y border-line">
        {submitted.map((campaign) => (
          <li key={campaign.id} className="py-3 font-semibold">
            {campaign.name}
            {!outcome && <span className="ml-2 text-sm text-muted">{results[campaign.outcome].title}</span>}
          </li>
        ))}
      </ul>
      <div className="mt-6 flex justify-end gap-2">
        {outcome !== 'registered' && (
          <a href={bank.registrationUrl} target="_blank" rel="noreferrer" className={buttonClass()}>
            前往{bank.name}
            <ArrowUpRight size={16} aria-hidden />
          </a>
        )}
        <Button variant="primary" onClick={cancelRun}>
          完成
        </Button>
      </div>
    </div>
  );
}
