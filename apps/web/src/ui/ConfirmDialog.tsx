import { Button } from './Button';
import { Dialog } from './Dialog';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmDialog = ({ open, title, description, confirmLabel, busy, onConfirm, onClose }: ConfirmDialogProps) => (
  <Dialog open={open} title={title} onClose={onClose}>
    <p className="leading-relaxed text-muted">{description}</p>
    <div className="mt-6 flex justify-end gap-2">
      <Button variant="quiet" onClick={onClose}>
        取消
      </Button>
      <Button variant="danger" busy={busy} onClick={onConfirm}>
        {confirmLabel}
      </Button>
    </div>
  </Dialog>
);
