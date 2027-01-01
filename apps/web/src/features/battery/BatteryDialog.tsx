import { closeBatteryAdvice, openAutoStartSettings, relaxBattery, useCatcher, usePending } from '@catcher/client';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';

export function BatteryDialog() {
  const { battery, draft, run, update } = useCatcher();
  const relaxing = usePending('relax-battery');
  const opening = usePending('open-auto-start-settings');
  const isLimited = battery?.isLimited ?? false;
  return (
    <Dialog
      open={Boolean(battery?.isOpen && !draft && !run && !update?.isOpen)}
      title={isLimited ? '省電機制可能擋住自動登錄' : '請確認「自動啟動」已開啟'}
      onClose={closeBatteryAdvice}
    >
      <p className="leading-relaxed text-muted">
        {isLimited
          ? '手機目前限制 CATCHER 在背景執行，時間到了可能不會登錄。請允許不受電池限制；如果開啟的是設定頁，請把電池用量改成「不受限制」。平常沒有登錄時不會執行，對電量影響很小。'
          : '這個品牌的手機可能會擋下背景登錄，而 App 無法得知開關的狀態。請在設定裡找到「自動啟動」並開啟，名稱和位置會因系統版本不同。'}
      </p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="quiet" onClick={closeBatteryAdvice}>
          {isLimited ? '稍後' : '已經開啟'}
        </Button>
        {isLimited ? (
          <Button variant="primary" busy={relaxing} onClick={relaxBattery}>
            解除限制
          </Button>
        ) : (
          <Button variant="primary" busy={opening} onClick={openAutoStartSettings}>
            前往設定
          </Button>
        )}
      </div>
    </Dialog>
  );
}
