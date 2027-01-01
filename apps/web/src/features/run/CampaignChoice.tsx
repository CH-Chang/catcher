import { submitSelection } from '@catcher/client';
import type { Campaign } from '@catcher/core';
import { useState } from 'react';
import { Button } from '../../ui/Button';
import { CampaignList, NoCampaigns } from './CampaignList';

export function CampaignChoice({ campaigns }: { campaigns: Campaign[] }) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  if (!campaigns.length) return <NoCampaigns />;
  return (
    <div>
      <h3 className="text-xl font-bold">沒有符合篩選的活動</h3>
      <p className="mt-1.5 text-muted">這是銀行目前開放的活動，可以直接勾選。</p>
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
