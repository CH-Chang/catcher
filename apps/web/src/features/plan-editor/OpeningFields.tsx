import { taipeiDate, type Opening } from '@catcher/core';
import { Calendar } from '../../ui/Calendar';
import { Segmented } from '../../ui/Segmented';
import { Select } from '../../ui/Select';
import { Switch } from '../../ui/Switch';

interface OpeningFieldsProps {
  opening: Opening;
  onChange: (opening: Opening) => void;
}

const pad = (value: number) => String(value).padStart(2, '0');
const hours = Array.from({ length: 24 }, (_, hour) => ({ value: pad(hour), label: `${pad(hour)} 時` }));
const minutes = Array.from({ length: 12 }, (_, index) => ({ value: pad(index * 5), label: `${pad(index * 5)} 分` }));

const today = () => {
  const { year, month, day } = taipeiDate(new Date());
  return `${year}-${pad(month + 1)}-${pad(day)}`;
};

export function OpeningFields({ opening, onChange }: OpeningFieldsProps) {
  const time = opening.type === 'always' ? '10:00' : opening.time;
  const changeType = (type: Opening['type']) => {
    if (type === 'monthly') onChange({ type, days: [1], time });
    else if (type === 'once') onChange({ type, date: today(), time });
    else onChange({ type });
  };
  return (
    <>
      <Segmented
        label="開放時間"
        value={opening.type}
        onChange={changeType}
        options={[
          { value: 'monthly', label: '每月固定' },
          { value: 'once', label: '指定日期' },
          { value: 'always', label: '隨時可登錄' },
        ]}
      />
      {opening.type === 'monthly' && (
        <MonthDays days={opening.days} onChange={(days) => onChange({ ...opening, days })} />
      )}
      {opening.type === 'monthly' && (
        <div className="enter flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">只開放當天</p>
            <p className="text-sm text-muted">當天結束後就不能登錄。</p>
          </div>
          <Switch
            label="只開放當天"
            checked={Boolean(opening.closesSameDay)}
            onChange={() => onChange({ ...opening, closesSameDay: !opening.closesSameDay })}
          />
        </div>
      )}
      {opening.type === 'once' && (
        <Calendar value={opening.date} min={today()} onChange={(date) => onChange({ ...opening, date })} />
      )}
      {opening.type !== 'always' && (
        <TimeSelect time={opening.time} onChange={(next) => onChange({ ...opening, time: next })} />
      )}
    </>
  );
}

function MonthDays({ days, onChange }: { days: number[]; onChange: (days: number[]) => void }) {
  const toggle = (day: number) =>
    onChange(days.includes(day) ? days.filter((value) => value !== day) : [...days, day].sort((a, b) => a - b));
  return (
    <div role="group" aria-label="每月哪幾天開放" className="enter grid grid-cols-7 gap-1 text-sm">
      {Array.from({ length: 31 }, (_, index) => index + 1).map((day) => (
        <button
          key={day}
          type="button"
          aria-label={`${day} 日`}
          aria-pressed={days.includes(day)}
          onClick={() => toggle(day)}
          className="press h-10 rounded-md tabular-nums hover:bg-sunken aria-pressed:bg-accent aria-pressed:font-bold aria-pressed:text-on-accent"
        >
          {day}
        </button>
      ))}
    </div>
  );
}

function TimeSelect({ time, onChange }: { time: string; onChange: (time: string) => void }) {
  const [hour, minute] = time.split(':');
  return (
    <div className="grid grid-cols-2 gap-3">
      <Select aria-label="時" value={hour} options={hours} onChange={(value) => onChange(`${value}:${minute}`)} />
      <Select aria-label="分" value={minute} options={minutes} onChange={(value) => onChange(`${hour}:${value}`)} />
    </div>
  );
}
