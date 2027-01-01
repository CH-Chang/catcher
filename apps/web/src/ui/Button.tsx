import type { ComponentProps } from 'react';
import { Progress } from './Progress';

const variants = {
  primary: 'bg-accent text-on-accent hover:opacity-90',
  secondary: 'border border-line bg-surface hover:border-ink',
  quiet: 'text-muted hover:bg-sunken hover:text-ink',
  danger: 'bg-danger text-canvas hover:opacity-90',
};

export const buttonClass = (variant: keyof typeof variants = 'secondary', className = '') =>
  `press relative inline-flex min-h-11 items-center justify-center gap-2 overflow-hidden rounded-lg px-4 text-sm font-semibold whitespace-nowrap disabled:cursor-default disabled:opacity-50 aria-busy:opacity-100 ${variants[variant]} ${className}`;

interface ButtonProps extends ComponentProps<'button'> {
  variant?: keyof typeof variants;
  busy?: boolean;
}

export function Button({ variant, busy = false, disabled, className, children, ...props }: ButtonProps) {
  const isFilled = variant === 'primary' || variant === 'danger';
  return (
    <button
      type="button"
      aria-busy={busy || undefined}
      disabled={disabled || busy}
      className={buttonClass(variant, className)}
      {...props}
    >
      {children}
      <Progress active={busy} className={`absolute! inset-x-0 bottom-0 ${isFilled ? 'progress-on-accent' : ''}`} />
    </button>
  );
}

export function IconButton({ className = '', ...props }: ComponentProps<'button'> & { 'aria-label': string }) {
  return (
    <button
      type="button"
      className={`press grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-ink ${className}`}
      {...props}
    />
  );
}
