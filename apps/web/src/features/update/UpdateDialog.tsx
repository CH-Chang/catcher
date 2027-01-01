import { installUpdate, postponeUpdate, useCatcher, usePending } from '@catcher/client';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';

export function UpdateDialog() {
  const { run, update, version } = useCatcher();
  const installing = usePending('install-update');
  const progress = update?.progress ?? 0;
  return (
    <Dialog open={Boolean(update?.isOpen && !run)} title="有新版本" onClose={postponeUpdate}>
      <p className="leading-relaxed text-muted">
        目前是 <span className="font-figure">v{version}</span>，可以更新到{' '}
        <span className="font-figure font-bold text-ink">v{update?.version}</span>。登錄資料和時刻表都會保留。
      </p>
      {installing && (
        <div
          role="progressbar"
          aria-label="下載更新"
          aria-valuenow={progress}
          className="mt-5 h-1 overflow-hidden rounded-full bg-sunken"
        >
          <div className="h-full origin-left bg-accent transition-transform duration-200" style={{ transform: `scaleX(${progress / 100})` }} />
        </div>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="quiet" disabled={installing} onClick={postponeUpdate}>
          稍後
        </Button>
        <Button variant="primary" disabled={installing} onClick={installUpdate}>
          {installing ? `下載中 ${progress}%` : '立即更新'}
        </Button>
      </div>
    </Dialog>
  );
}
