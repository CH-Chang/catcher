import type { Campaign } from '@catcher/core';
import { Checkbox } from '../../ui/Checkbox';

interface CampaignListProps {
  campaigns: Campaign[];
  selected: ReadonlySet<string>;
  lockRegistered?: boolean;
  onChange: (selected: ReadonlySet<string>) => void;
}

export function CampaignList({ campaigns, selected, lockRegistered = false, onChange }: CampaignListProps) {
  const toggle = (id: string, checked: boolean) => {
    const next = new Set(selected);
    if (checked) next.add(id);
    else next.delete(id);
    onChange(next);
  };
  return (
    <div className="stagger -mx-3 mt-4">
      {campaigns.map(({ id, name, registered }) => (
        <Checkbox
          key={id}
          checked={selected.has(id) || (lockRegistered && registered)}
          disabled={lockRegistered && registered}
          onChange={(checked) => toggle(id, checked)}
        >
          {name}
          {registered && <span className="ml-2 text-sm font-semibold text-accent">已登錄</span>}
        </Checkbox>
      ))}
    </div>
  );
}

export const NoCampaigns = () => (
  <div>
    <h3 className="text-xl font-bold">目前沒有可以登錄的活動</h3>
    <p className="mt-2 text-muted">銀行還沒放上活動，或名額已經登錄完了。</p>
  </div>
);
