import { CalendarDays } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { Button, IconButton } from './Button';
import { Field } from './Field';
import { placePanel } from './place-panel';
import { useCloseOnScroll } from './use-close-on-scroll';
import { WheelColumn } from './WheelColumn';

interface DateFieldProps {
  label: string;
  value: string;
  placeholder: string;
  initial: string;
  onChange: (digits: string) => void;
}

const firstYear = 1900;
const panelSize = { width: 304, height: 300 };

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index);

const years = range(firstYear, new Date().getFullYear());
const months = range(1, 12);

const daysIn = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

const partsOf = (digits: string) => [digits.slice(0, 4), digits.slice(4, 6), digits.slice(6, 8)];

const format = (digits: string) => partsOf(digits).filter(Boolean).join('/');

const compose = (year: number, month: number, day: number) =>
  [year, String(month).padStart(2, '0'), String(Math.min(day, daysIn(year, month))).padStart(2, '0')].join('');

function isDate(digits: string) {
  const [year, month, day] = partsOf(digits).map(Number);
  return years.includes(year) && months.includes(month) && day >= 1 && day <= daysIn(year, month);
}

export function DateField({ label, value, placeholder, initial, onChange }: DateFieldProps) {
  const panelId = useId();
  const field = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const shown = isDate(value) ? value : initial;
  const [year, month, day] = partsOf(shown).map(Number);

  useCloseOnScroll(open, panel);

  const confirm = () => {
    onChange(shown);
    panel.current?.hidePopover();
  };

  return (
    <Field label={label}>
      {(ids) => (
        <>
          <div ref={field} className="relative">
            <input
              {...ids}
              value={format(value)}
              inputMode="numeric"
              required
              autoComplete="off"
              placeholder={placeholder}
              onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, 8))}
              className="field pr-12"
            />
            <IconButton aria-label={`選擇${label}`} popoverTarget={panelId} className="absolute! top-0 right-0">
              <CalendarDays size={18} />
            </IconButton>
          </div>
          <div
            ref={panel}
            id={panelId}
            popover="auto"
            role="dialog"
            aria-label={label}
            onBeforeToggle={(event) => {
              if (event.newState === 'open') placePanel(field.current!, panel.current!, panelSize.height, panelSize.width);
            }}
            onToggle={(event) => setOpen(event.newState === 'open')}
            className="popover fixed m-0 rounded-lg border border-line bg-surface p-2 text-ink shadow-[0_24px_60px_-20px_rgb(0_0_0/0.4)]"
          >
            {open && (
              <div className="date-wheel grid grid-cols-[1.3fr_1fr_1fr]">
                <WheelColumn label="年" unit="年" options={years} value={year} onChange={(next) => onChange(compose(next, month, day))} />
                <WheelColumn label="月" unit="月" options={months} value={month} onChange={(next) => onChange(compose(year, next, day))} />
                <WheelColumn
                  label="日"
                  unit="日"
                  options={range(1, daysIn(year, month))}
                  value={day}
                  onChange={(next) => onChange(compose(year, month, next))}
                />
              </div>
            )}
            <Button variant="primary" onClick={confirm} className="mt-2 w-full">
              完成
            </Button>
          </div>
        </>
      )}
    </Field>
  );
}
