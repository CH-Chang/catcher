import { useCatcher } from '@catcher/client';
import { isPattern, selectCampaigns, type CampaignFilter } from '@catcher/core';
import { useState } from 'react';
import { TextField } from '../../ui/Field';
import { Segmented } from '../../ui/Segmented';

interface FilterFieldsProps {
  bankId: string;
  filter: CampaignFilter;
  onChange: (filter: CampaignFilter) => void;
}

const patternLimit = 4_000;
const invalidPattern = '格式不正確，請檢查括號或特殊符號';

export function FilterFields({ bankId, filter, onChange }: FilterFieldsProps) {
  const { include, exclude } = filter;
  const [isMatching, setMatching] = useState(false);
  const scope = isMatching || include || exclude ? 'match' : 'all';

  const change = (next: CampaignFilter) => {
    setMatching(true);
    onChange(next);
  };

  const changeScope = (next: 'all' | 'match') => {
    setMatching(next === 'match');
    if (next === 'all') onChange({ include: '', exclude: '' });
  };

  return (
    <>
      <Segmented
        label="要登錄哪些活動"
        value={scope}
        onChange={changeScope}
        options={[
          { value: 'all', label: '全部登錄' },
          { value: 'match', label: '依名稱篩選' },
        ]}
      />
      {scope === 'match' && (
        <div className="enter grid gap-5">
          <TextField
            label="名稱包含"
            value={include}
            maxLength={patternLimit}
            placeholder="日本|旅遊"
            hint="用 | 隔開多個關鍵字，也可以寫正規表示式。"
            error={isPattern(include) ? undefined : invalidPattern}
            onChange={(event) => change({ include: event.target.value, exclude })}
          />
          <TextField
            label="排除"
            value={exclude}
            maxLength={patternLimit}
            placeholder="分期|保費"
            error={isPattern(exclude) ? undefined : invalidPattern}
            onChange={(event) => change({ include, exclude: event.target.value })}
          />
        </div>
      )}
      <MatchPreview bankId={bankId} filter={filter} />
    </>
  );
}

function MatchPreview({ bankId, filter }: { bankId: string; filter: CampaignFilter }) {
  const campaigns = useCatcher((state) => state.catalogs[bankId]);
  if (!campaigns?.length || !isPattern(filter.include) || !isPattern(filter.exclude)) return null;
  const matched = new Set(selectCampaigns(campaigns, filter));
  return (
    <section aria-label="篩選結果" className="enter">
      <h3 className="text-sm font-semibold">
        目前 {campaigns.length} 個活動中，會登錄 <span className="text-accent tabular-nums">{matched.size}</span> 個
      </h3>
      <ul className="mt-2 grid gap-1.5 text-sm">
        {campaigns.map((campaign) => (
          <li
            key={campaign.id}
            className={`transition duration-300 ${matched.has(campaign) ? 'font-semibold' : 'translate-x-1 text-muted line-through opacity-60'}`}
          >
            {campaign.name}
          </li>
        ))}
      </ul>
    </section>
  );
}
