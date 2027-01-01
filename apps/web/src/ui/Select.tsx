import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

export interface SelectOption<Value> {
  value: Value;
  label: string;
  icon?: ReactNode;
}

interface SelectProps<Value> {
  options: SelectOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  id?: string;
  'aria-label'?: string;
  'aria-describedby'?: string;
}

const gap = 6;
const panelHeight = 288;

export function Select<Value extends string | number>({ options, value, onChange, ...props }: SelectProps<Value>) {
  const listId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const selected = options.findIndex((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (!panel.current?.contains(event.target as Node)) panel.current?.hidePopover();
    };
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  const place = () => {
    const { left, top, bottom, width } = trigger.current!.getBoundingClientRect();
    const { style } = panel.current!;
    const height = Math.min(panelHeight, options.length * 44 + 10);
    const fitsBelow = bottom + gap + height < innerHeight || top < height;
    style.left = `${left}px`;
    style.minWidth = `${width}px`;
    style.top = `${fitsBelow ? bottom + gap : top - gap - height}px`;
  };

  const choose = (index: number) => {
    panel.current?.hidePopover();
    if (options[index]) onChange(options[index].value);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowDown: Math.min(active + 1, options.length - 1),
      ArrowUp: Math.max(active - 1, 0),
      Home: 0,
      End: options.length - 1,
    };
    if (!open) {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      panel.current?.showPopover();
      setOpen(true);
    } else if (event.key in moves) {
      event.preventDefault();
      setActive(moves[event.key]);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      choose(active);
    } else if (event.key === 'Tab') {
      panel.current?.hidePopover();
    }
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        popoverTarget={listId}
        onKeyDown={onKeyDown}
        className="field press flex items-center justify-between gap-2 text-left"
        {...props}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          {options[selected]?.icon}
          <span className="truncate tabular-nums">{options[selected]?.label ?? '請選擇'}</span>
        </span>
        <ChevronDown size={16} aria-hidden className={`shrink-0 text-muted ${open ? 'rotate-180' : ''}`} />
      </button>
      <div
        ref={panel}
        id={listId}
        popover="auto"
        role="listbox"
        onBeforeToggle={(event) => {
          if (event.newState !== 'open') return;
          place();
          setActive(Math.max(selected, 0));
        }}
        onToggle={(event) => setOpen(event.newState === 'open')}
        className="popover fixed m-0 max-h-72 overflow-y-auto overscroll-contain rounded-lg border border-line bg-surface p-1 text-ink shadow-[0_24px_60px_-20px_rgb(0_0_0/0.4)]"
      >
        {options.map((option, index) => (
          <div
            key={option.value}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === selected}
            data-active={index === active || undefined}
            onPointerMove={() => setActive(index)}
            onClick={() => choose(index)}
            className="flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-md px-2.5 transition-colors active:bg-line aria-selected:font-semibold data-active:bg-sunken"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              {option.icon}
              <span className="truncate tabular-nums">{option.label}</span>
            </span>
            {index === selected && <Check size={16} aria-hidden className="shrink-0 text-accent" />}
          </div>
        ))}
      </div>
    </>
  );
}
