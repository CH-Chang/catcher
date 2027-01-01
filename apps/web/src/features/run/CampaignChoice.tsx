import { submitSelection } from '@catcher/client';
import type { Campaign } from '@catcher/core';
import { useState } from 'react';
import { Button } from '../../ui/Button';
import { Checkbox } from '../../ui/Checkbox';

export function CampaignChoice({ campaigns }: { campaigns: Campaign[] }) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const toggle = (id: string, checked: boolean) => {
    const next = new Set(selected);
    if (checked) next.add(id);
    else next.delete(id);
    setSelected(next);
  };
  if (!campaigns.length) {
    return (
      <div>
        <h3 className="text-xl font-bold">目前沒有可以登錄的活動</h3>
        <p className="mt-2 text-muted">銀行還沒放上活動，或名額已經登錄完了。</p>
      </div>
    );
  }
  return (
    <div>
      <h3 className="text-xl font-bold">沒有符合篩選的活動</h3>
      <p className="mt-1.5 text-muted">這是銀行目前開放的活動，可以直接勾選。</p>
      <div className="stagger -mx-3 mt-4">
        {campaigns.map(({ id, name, registered }) => (
          <Checkbox
            key={id}
            checked={registered || selected.has(id)}
            disabled={registered}
            onChange={(checked) => toggle(id, checked)}
          >
            {name}
          </Checkbox>
        ))}
      </div>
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
