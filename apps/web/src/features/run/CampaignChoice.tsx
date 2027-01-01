import { submitSelection } from '@catcher/client';
import { selectCampaigns, withoutConflicts, type Campaign, type CampaignFilter } from '@catcher/core';
import { useState } from 'react';
import { Button } from '../../ui/Button';
import { CampaignList, NoCampaigns } from './CampaignList';

export function CampaignChoice({ campaigns, filter }: { campaigns: Campaign[]; filter: CampaignFilter }) {
  const matched = selectCampaigns(campaigns, filter).filter(({ registered }) => !registered);
  const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set(withoutConflicts(matched).map(({ id }) => id)));
  if (!campaigns.length) return <NoCampaigns />;
  return (
    <div>
      <h3 className="text-xl font-bold">{matched.length ? '有活動只能選一項' : '沒有符合篩選的活動'}</h3>
      <p className="mt-1.5 text-muted">
        {matched.length ? '選好後再送出，銀行可能不接受更改。' : '這是銀行目前開放的活動，可以直接勾選。'}
      </p>
      <CampaignList campaigns={campaigns} selected={selected} lockRegistered onChange={setSelected} />
      <Button
        variant="primary"
        disabled={!selected.size}
        onClick={() => submitSelection(campaigns.filter(({ id }) => selected.has(id)))}
        className="mt-5 w-full"
      >
        {selected.size ? `登錄 ${selected.size} 個活動` : '請先勾選活動'}
      </Button>
    </div>
  );
}
