import { toggleReminders, useCatcher, usePending } from '@catcher/client';
import { useState } from 'react';
import { Switch } from '../../ui/Switch';

export function BackgroundSwitch() {
  const { reminders, runsInBackground } = useCatcher();
  const [wasOn] = useState(reminders === 'on');
  const toggling = usePending('toggle-reminders');
  if (!runsInBackground || wasOn) return null;
  const isBlocked = reminders === 'blocked';
  return (
    <div className="enter flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-semibold">背景登錄</p>
        <p className={`text-sm ${reminders === 'on' ? 'text-muted' : 'text-danger'}`}>
          {reminders === 'on' && '開放時間到了會自動執行。'}
          {reminders === 'off' && '還沒開啟，時間到了不會登錄，也不會提醒。'}
          {isBlocked && '通知已被封鎖，請先到手機的設定允許通知，否則不會自動登錄。'}
        </p>
      </div>
      <Switch label="背景登錄" checked={reminders === 'on'} disabled={toggling || isBlocked} onChange={toggleReminders} />
    </div>
  );
}
