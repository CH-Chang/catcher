import { pickCampaigns, submitSelection } from '@catcher/client';
import { withoutConflicts, type Campaign } from '@catcher/core';
import { useState } from 'react';
import { Button } from '../../ui/Button';
import { CampaignList, NoCampaigns } from './CampaignList';

interface CampaignBrowserProps {
  bankId: string;
  campaigns: Campaign[];
  canSubmit?: boolean;
}

export function CampaignBrowser({ bankId, campaigns, canSubmit = false }: CampaignBrowserProps) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  if (!campaigns.length) return <NoCampaigns />;
  const picked = campaigns.filter(({ id }) => selected.has(id));
  const remaining = picked.filter(({ registered }) => !registered);
  const selectable = withoutConflicts(campaigns);
  const isAllSelected = selectable.every(({ id }) => selected.has(id));
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-xl font-bold">目前有 {campaigns.length} 個活動</h3>
        <Button variant="quiet" onClick={() => setSelected(new Set(isAllSelected ? [] : selectable.map(({ id }) => id)))}>
          {isAllSelected ? '取消全選' : '全選'}
        </Button>
      </div>
      <CampaignList campaigns={campaigns} selected={selected} onChange={setSelected} />
      <div className="mt-5 flex justify-end gap-2 *:flex-1 sm:*:flex-none">
        {canSubmit && (
          <Button disabled={!remaining.length} onClick={() => submitSelection(remaining)}>
            現在登錄
          </Button>
        )}
        <Button variant="primary" disabled={!picked.length} onClick={() => pickCampaigns(bankId, picked)}>
          {picked.length ? `帶入 ${picked.length} 個活動` : '請先勾選活動'}
        </Button>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">帶入後設定開放時間，下一期同名的活動也會一起登錄。</p>
    </div>
  );
}
