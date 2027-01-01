import { clearIdentity, signOut, toggleReminders, useCatcher, usePending, type ReminderState } from '@catcher/client';
import { useState, type ReactNode } from 'react';
import { PageTitle } from '../../app/PageTitle';
import { setTheme, useTheme } from '../../app/theme';
import { Button } from '../../ui/Button';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { Dialog } from '../../ui/Dialog';
import { Segmented } from '../../ui/Segmented';
import { Switch } from '../../ui/Switch';
import { IdentityForm } from './IdentityForm';

const reminderNotes: Record<ReminderState, string> = {
  on: '活動開放前會傳送通知到這台裝置。',
  off: '開啟後，活動開放前會傳送通知到這台裝置。',
  blocked: '瀏覽器已封鎖通知，請到網站權限設定允許通知。',
  unsupported: '目前的環境不支援推播。iPhone 請先把網站加入主畫面。',
};

export function SettingsPage() {
  const { identity, reminders, user } = useCatcher();
  const theme = useTheme((state) => state.theme);
  const [dialog, setDialog] = useState<'identity' | 'clear' | 'sign-out' | null>(null);
  const toggling = usePending('toggle-reminders');
  const clearing = usePending('clear-identity');
  const signingOut = usePending('sign-out');
  const close = () => setDialog(null);
  return (
    <>
      <PageTitle>設定</PageTitle>
      <div className="stagger divide-y divide-line border-y border-line">
        <Row
          title="登錄資料"
          note={identity ? `${identity.idNumber.slice(0, 3)}＊＊＊＊${identity.idNumber.slice(-3)}` : '填寫後才能協助登錄。'}
        >
          {identity && (
            <Button variant="quiet" onClick={() => setDialog('clear')}>
              清除
            </Button>
          )}
          <Button onClick={() => setDialog('identity')}>{identity ? '修改' : '填寫'}</Button>
        </Row>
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
          <Button onClick={() => setDialog('sign-out')}>登出</Button>
        </Row>
      </div>
      <Dialog open={dialog === 'identity'} title="登錄資料" onClose={close}>
        <IdentityForm submitLabel="儲存" onSaved={close} />
      </Dialog>
      <ConfirmDialog
        open={dialog === 'clear'}
        title="清除登錄資料？"
        description="清除後，下次登錄要重新填寫身分證字號和生日。"
        confirmLabel="清除資料"
        busy={clearing}
        onConfirm={async () => (await clearIdentity()) && close()}
        onClose={close}
      />
      <ConfirmDialog
        open={dialog === 'sign-out'}
        title="要登出嗎？"
        description="這台裝置上的登錄資料會一併清除，也不會再收到提醒。"
        confirmLabel="登出"
        busy={signingOut}
        onConfirm={signOut}
        onClose={close}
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
