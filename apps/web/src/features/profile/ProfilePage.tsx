import { signOut, toggleReminders, useCatcher, usePending, type ReminderState } from '@catcher/client';
import { useState, type ReactNode } from 'react';
import { PageTitle } from '../../app/PageTitle';
import { setTheme, useTheme } from '../../app/theme';
import { Button } from '../../ui/Button';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { Segmented } from '../../ui/Segmented';
import { Switch } from '../../ui/Switch';
import { IdentitySection } from './IdentitySection';

const reminderNotes: Record<ReminderState, string> = {
  on: '活動開放前會傳送通知到這台裝置。',
  off: '開啟後，活動開放前會傳送通知到這台裝置。',
  blocked: '瀏覽器已封鎖通知，請到網站權限設定允許通知。',
  unsupported: '目前的環境不支援推播。iPhone 請先把網站加入主畫面。',
};

export function ProfilePage() {
  const { reminders, user } = useCatcher();
  const theme = useTheme((state) => state.theme);
  const [leaving, setLeaving] = useState(false);
  const toggling = usePending('toggle-reminders');
  const signingOut = usePending('sign-out');
  return (
    <>
      <PageTitle>個人設定</PageTitle>
      <div className="stagger divide-y divide-line border-t-2 border-b border-t-ink border-b-line">
        <IdentitySection />
        <Row title="開放提醒" note={reminderNotes[reminders]}>
          <Switch
            label="開放提醒"
            checked={reminders === 'on'}
            disabled={toggling || reminders === 'blocked' || reminders === 'unsupported'}
            onChange={toggleReminders}
          />
        </Row>
        <div className="max-w-md py-5">
          <Segmented
            label="外觀"
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'system', label: '跟隨系統' },
              { value: 'light', label: '淺色' },
              { value: 'dark', label: '深色' },
            ]}
          />
        </div>
        <Row title={user?.name || '帳號'} note={user?.email ?? ''}>
          <Button onClick={() => setLeaving(true)}>登出</Button>
        </Row>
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

const Row = ({ title, note, children }: { title: string; note: string; children: ReactNode }) => (
  <section className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5">
    <div className="min-w-0 flex-1 basis-56">
      <h2 className="font-semibold">{title}</h2>
      <p className="mt-0.5 text-sm leading-relaxed text-muted">{note}</p>
    </div>
    <div className="flex gap-2">{children}</div>
  </section>
);
