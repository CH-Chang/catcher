import { currentTime, pickCampaigns, registerCampaigns, useCatcher } from '@catcher/client';
import { canRegister, isPattern, selectCampaigns, withoutConflicts, type Bank, type Campaign } from '@catcher/core';
import { useState } from 'react';
import { Button } from '../../ui/Button';
import { TextField } from '../../ui/Field';
import { CampaignList, NoCampaigns } from './CampaignList';

interface CampaignBrowserProps {
  bank: Bank;
  campaigns: Campaign[];
}

export function CampaignBrowser({ bank, campaigns }: CampaignBrowserProps) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [pattern, setPattern] = useState('');
  const runsInBackground = useCatcher((state) => state.runsInBackground);
  if (!campaigns.length) return <NoCampaigns />;
  const isValid = isPattern(pattern);
  const visible = isValid ? selectCampaigns(campaigns, { include: pattern, exclude: '' }) : campaigns;
  const picked = visible.filter(({ id }) => selected.has(id));
  const isOpen = (campaign: Campaign) => canRegister(campaign, currentTime());
  const remaining = picked.length ? picked.filter(isOpen) : withoutConflicts(visible.filter(isOpen));
  const sharesOpening = new Set(picked.map(({ opensAt }) => opensAt)).size < 2;
  const registered = visible.filter((campaign) => campaign.registered);
  const scope = picked.length ? `勾選的 ${picked.length} 個` : pattern ? '符合篩選的' : '全部';

  const routineNote = runsInBackground ? '設為例行後，每期開放時會自動登錄。' : '設為例行後，每期開放前會提醒你回來登錄。';

  const register = () => {
    void registerCampaigns(bank, remaining);
    document.getElementById('code')?.focus();
  };

  return (
    <div>
      <h3 className="mb-4 text-xl font-bold">目前有 {campaigns.length} 個活動</h3>
      <TextField
        label="篩選名稱"
        value={pattern}
        placeholder="魔BUY|旅遊"
        hint="用 | 隔開多個關鍵字，也可以寫正規表示式。"
        error={isValid ? undefined : '格式不正確，請檢查括號或特殊符號'}
        onChange={(event) => setPattern(event.target.value)}
      />
      <CampaignList campaigns={visible.filter((campaign) => !campaign.registered)} selected={selected} onChange={setSelected} />
      {registered.length > 0 && (
        <section aria-label="已登錄的活動" className="mt-6">
          <h4 className="font-bold">已登錄 {registered.length} 個</h4>
          <CampaignList campaigns={registered} selected={selected} onChange={setSelected} />
        </section>
      )}
      {!visible.length && <p className="py-4 text-muted">沒有名稱符合的活動</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-2 *:flex-1 sm:*:flex-none">
        <Button disabled={!isValid || !remaining.length} onClick={register}>
          現在登錄 {remaining.length} 個
        </Button>
        <Button variant="primary" disabled={!isValid || !sharesOpening} onClick={() => pickCampaigns(bank.id, picked, pattern)}>
          {scope}設為例行活動
        </Button>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        {sharesOpening ? routineNote : '開放時間不同的活動要分開設定。'}
      </p>
    </div>
  );
}
