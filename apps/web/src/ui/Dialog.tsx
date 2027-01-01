import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { IconButton } from './Button';

const exitTime = 320;

interface DialogProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

function usePresence(open: boolean) {
  const [present, setPresent] = useState(open);
  useEffect(() => {
    if (open) return setPresent(true);
    const timer = setTimeout(() => setPresent(false), exitTime);
    return () => clearTimeout(timer);
  }, [open]);
  return open || present;
}

export function Dialog({ children, title, ...props }: DialogProps) {
  const present = usePresence(props.open);
  const content = useRef({ title, children });
  if (props.open) content.current = { title, children };
  return present ? <DialogFrame {...props} {...content.current} /> : null;
}

function DialogFrame({ open, title, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => event.target === event.currentTarget && onClose()}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl bg-surface text-ink sm:m-auto sm:max-w-lg sm:rounded-2xl"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-surface py-3 pr-3 pl-6">
        <h2 id={titleId} className="text-lg font-bold">
          {title}
        </h2>
        <IconButton aria-label="關閉" onClick={onClose}>
          <X size={20} />
        </IconButton>
      </div>
      <div className="px-6 pt-1 pb-[max(1.5rem,env(safe-area-inset-bottom))]">{children}</div>
    </dialog>
  );
}
