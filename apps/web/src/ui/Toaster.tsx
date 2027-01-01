import { dismissToast, useCatcher } from '@catcher/client';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { useEffect, useRef } from 'react';

const visibleTime = 4_500;

export function Toaster() {
  const toast = useCatcher((state) => state.toast);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!toast) return;
    ref.current?.showPopover();
    const timer = setTimeout(() => dismissToast(toast.id), visibleTime);
    return () => clearTimeout(timer);
  }, [toast]);

  const Icon = toast?.tone === 'error' ? CircleAlert : CircleCheck;
  return (
    <div role="status" aria-live="polite">
      {toast && (
        <div
          key={toast.id}
          ref={ref}
          popover="manual"
          className="popover fixed inset-x-0 top-4 mx-auto w-fit max-w-[calc(100vw-2rem)] rounded-lg bg-ink text-canvas shadow-[0_24px_60px_-20px_rgb(0_0_0/0.5)]"
        >
          <button type="button" onClick={() => dismissToast(toast.id)} className="press flex min-h-12 items-center gap-2.5 px-4 text-left text-sm font-semibold">
            <Icon size={18} aria-hidden className="shrink-0" />
            {toast.message}
          </button>
        </div>
      )}
    </div>
  );
}
