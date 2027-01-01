import { currentTime } from '@catcher/client';
import { canRegister, type Campaign } from '@catcher/core';
import { Checkbox } from '../../ui/Checkbox';
import { formatDay, formatTime } from '../../ui/format';

interface CampaignListProps {
  campaigns: Campaign[];
  selected: ReadonlySet<string>;
  onlyRegistrable?: boolean;
  onChange: (selected: ReadonlySet<string>) => void;
}

export function CampaignList({ campaigns, selected, onlyRegistrable = false, onChange }: CampaignListProps) {
  const toggle = ({ id, exclusiveGroup }: Campaign, checked: boolean) => {
    const next = new Set(selected);
    if (checked && exclusiveGroup) {
      for (const campaign of campaigns) if (campaign.exclusiveGroup === exclusiveGroup) next.delete(campaign.id);
    }
    if (checked) next.add(id);
    else next.delete(id);
    onChange(next);
  };
  return (
    <div className="flip-list mt-4 grid gap-1.5">
      {campaigns.map((campaign) => (
        <Checkbox
          key={campaign.id}
          className="slat"
          checked={selected.has(campaign.id) || (onlyRegistrable && campaign.registered)}
          disabled={onlyRegistrable && !canRegister(campaign, currentTime())}
          onChange={(checked) => toggle(campaign, checked)}
        >
          {campaign.name}
          {campaign.registered && <span className="ml-2 text-sm font-semibold text-accent">已登錄</span>}
          {campaign.opensAt && <span className="ml-2 text-sm text-muted">{formatOpensAt(campaign.opensAt)}</span>}
          {campaign.upcoming && <span className="ml-2 text-sm text-muted">尚未開放</span>}
          {campaign.exclusiveGroup && <span className="ml-2 text-sm text-muted">同活動擇一</span>}
        </Checkbox>
      ))}
    </div>
  );
}

function formatOpensAt(opensAt: string) {
  const date = new Date(opensAt);
  return `${formatDay(date)} ${formatTime(date)} 開放`;
}

export const NoCampaigns = () => (
  <div>
    <h3 className="text-xl font-bold">目前沒有可以登錄的活動</h3>
    <p className="mt-2 text-muted">銀行還沒放上活動，或名額已經登錄完了。</p>
  </div>
);
