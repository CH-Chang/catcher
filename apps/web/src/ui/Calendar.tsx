import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { IconButton } from './Button';

interface CalendarProps {
  value: string;
  min: string;
  onChange: (date: string) => void;
}

const weekdays = ['日', '一', '二', '三', '四', '五', '六'];

const monthOf = (date: string) => date.slice(0, 7);

const shiftMonth = (month: string, offset: number) => {
  const [year, index] = month.split('-').map(Number);
  return new Date(Date.UTC(year, index - 1 + offset, 1)).toISOString().slice(0, 7);
};

export function Calendar({ value, min, onChange }: CalendarProps) {
  const [month, setMonth] = useState(monthOf(value || min));
  const [year, index] = month.split('-').map(Number);
  const firstWeekday = new Date(Date.UTC(year, index - 1, 1)).getUTCDay();
  const length = new Date(Date.UTC(year, index, 0)).getUTCDate();
  return (
    <div className="rounded-lg border border-line p-2">
      <div className="flex items-center justify-between">
        <IconButton aria-label="上個月" disabled={month <= monthOf(min)} onClick={() => setMonth(shiftMonth(month, -1))} className="disabled:opacity-30">
          <ChevronLeft size={18} />
        </IconButton>
        <span aria-live="polite" className="font-semibold tabular-nums">
          {year} 年 {index} 月
        </span>
        <IconButton aria-label="下個月" onClick={() => setMonth(shiftMonth(month, 1))}>
          <ChevronRight size={18} />
        </IconButton>
      </div>
      <div key={month} className="enter grid grid-cols-7 text-center text-sm">
        {weekdays.map((weekday) => (
          <span key={weekday} aria-hidden className="py-1.5 text-muted">
            {weekday}
          </span>
        ))}
        {Array.from({ length }, (_, offset) => {
          const day = offset + 1;
          const date = `${month}-${String(day).padStart(2, '0')}`;
          return (
            <button
              key={date}
              type="button"
              aria-label={`${index} 月 ${day} 日`}
              aria-pressed={date === value}
              disabled={date < min}
              onClick={() => onChange(date)}
              style={day === 1 ? { gridColumnStart: firstWeekday + 1 } : undefined}
              className="press h-10 rounded-md tabular-nums hover:bg-sunken disabled:opacity-30 aria-pressed:bg-accent aria-pressed:font-bold aria-pressed:text-on-accent"
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}
