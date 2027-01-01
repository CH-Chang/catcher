import { checkUpdate, chooseConnection, openBatteryAdvice, signOut, toggleReminders, useCatcher, usePending, type ReminderState } from '@catcher/client';
import { useState } from 'react';
import { PageTitle } from '../../app/PageTitle';
import { setTheme, useTheme } from '../../app/theme';
import { Button } from '../../ui/Button';
import { ConnectionChoice } from '../../ui/ConnectionChoice';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { Segmented } from '../../ui/Segmented';
import { Switch } from '../../ui/Switch';
import { IdentitySection } from './IdentitySection';
import { ProfileRow } from './ProfileRow';

const reminderNotes: Record<ReminderState, string> = {
  on: '活動開放前會傳送通知到這台裝置。',
  off: '開啟後，活動開放前會傳送通知到這台裝置。',
  blocked: '通知已被封鎖，請到瀏覽器或手機的設定允許通知。',
  unsupported: '目前的環境不支援推播。iPhone 請先把網站加入主畫面。',
};

const backgroundNotes: Record<ReminderState, string> = {
  ...reminderNotes,
  on: '開放時間到了會自動登錄。驗證碼會自動填入，失敗三次才用通知請你輸入。',
  off: '開啟後，不用打開 App 也會在開放時自動登錄。沒開啟時不會登錄，也不會提醒。',
};

export function ProfilePage() {
  const { battery, connection, method, reminders, runsInBackground, unavailable, user, version } = useCatcher();
  const theme = useTheme((state) => state.theme);
  const [leaving, setLeaving] = useState(false);
  const toggling = usePending('toggle-reminders');
  const checking = usePending('check-update');
  const signingOut = usePending('sign-out');
  return (
    <>
      <PageTitle>個人設定</PageTitle>
      <div className="stagger divide-y divide-line border-t-2 border-b border-t-ink border-b-line">
        <IdentitySection />
        {unavailable && (
          <ProfileRow title="連線方式" note="查詢活動與登錄時，怎麼連到銀行。">
            <ConnectionChoice value={connection} onChange={chooseConnection} />
          </ProfileRow>
        )}
        <ProfileRow
          title={runsInBackground ? '背景登錄' : '開放提醒'}
          note={(runsInBackground ? backgroundNotes : reminderNotes)[reminders]}
        >
          <div className="md:justify-self-end">
            <Switch
              label={runsInBackground ? '背景登錄' : '開放提醒'}
              checked={reminders === 'on'}
              disabled={toggling || reminders === 'blocked' || reminders === 'unsupported'}
              onChange={toggleReminders}
            />
          </div>
        </ProfileRow>
        {battery && reminders === 'on' && (battery.isLimited || battery.needsAutoStart) && (
          <ProfileRow
            title="背景執行限制"
            note={battery.isLimited ? '手機限制了背景執行，可能不會準時登錄。' : '請確認手機設定裡的「自動啟動」已開啟。'}
          >
            <Button onClick={openBatteryAdvice} className="justify-self-start md:justify-self-end">
              {battery.isLimited ? '解除限制' : '查看說明'}
            </Button>
          </ProfileRow>
        )}
        <ProfileRow title="外觀" note="選擇畫面的明暗。">
          <Segmented
            label="外觀"
            hideLabel
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'system', label: '跟隨系統' },
              { value: 'light', label: '淺色' },
              { value: 'dark', label: '深色' },
            ]}
          />
        </ProfileRow>
        {version && (
          <ProfileRow title="版本" note={`目前是 v${version}。`}>
            <Button busy={checking} onClick={checkUpdate} className="justify-self-start md:justify-self-end">
              檢查更新
            </Button>
          </ProfileRow>
        )}
        {method && (
          <ProfileRow title={user?.name || '帳號'} note={user?.email ?? ''}>
            <Button onClick={() => setLeaving(true)} className="justify-self-start md:justify-self-end">
              登出
            </Button>
          </ProfileRow>
        )}
      </div>
      <ConfirmDialog
        open={leaving}
        title="要登出嗎？"
        description="這台裝置上的登錄資料會一併清除，也不會再收到提醒。"
        confirmLabel="登出"
        busy={signingOut}
        onConfirm={signOut}
        onClose={() => setLeaving(false)}
      />
    </>
  );
}
