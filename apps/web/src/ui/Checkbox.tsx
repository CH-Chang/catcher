import type { ReactNode } from 'react';

interface CheckboxProps {
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}

export const Checkbox = ({ checked, disabled, onChange, children }: CheckboxProps) => (
  <label className="press flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-3 outline-accent hover:bg-sunken has-disabled:cursor-default has-disabled:opacity-50 has-focus-visible:outline-2">
    <input
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(event) => onChange(event.target.checked)}
      className="peer sr-only"
    />
    <span className="grid size-5 shrink-0 place-items-center rounded border-2 border-muted transition-colors peer-checked:border-accent peer-checked:bg-accent">
      {checked && (
        <svg viewBox="0 0 16 16" aria-hidden className="size-4 fill-none stroke-on-accent stroke-[2.5]">
          <path d="M3.5 8.5 6.5 11.5 12.5 5" pathLength={1} className="draw" />
        </svg>
      )}
    </span>
    <span className="min-w-0 py-2 leading-snug">{children}</span>
  </label>
);
