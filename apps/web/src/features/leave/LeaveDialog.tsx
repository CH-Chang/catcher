import { leaveApp, stayInApp, useCatcher } from '@catcher/client';
import { ConfirmDialog } from '../../ui/ConfirmDialog';

export function LeaveDialog() {
  const isLeaving = useCatcher((state) => state.isLeaving);
  const registersAlone = useCatcher((state) => state.reminders === 'on');
  return (
    <ConfirmDialog
      open={isLeaving}
      title="要離開 CATCHER 嗎？"
      description={registersAlone ? '背景登錄已開啟，離開後時間到仍會自動登錄。' : '背景登錄沒有開啟，離開後不會自動登錄。'}
      confirmLabel="離開"
      busy={false}
      onConfirm={leaveApp}
      onClose={stayInApp}
    />
  );
}
