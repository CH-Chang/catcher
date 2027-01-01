import { useId } from 'react';

interface SegmentedProps<Value extends string> {
  label: string;
  options: { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
}

export function Segmented<Value extends string>({ label, options, value, onChange }: SegmentedProps<Value>) {
  const name = useId();
  const selected = options.findIndex((option) => option.value === value);
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">{label}</legend>
      <div
        className="relative grid rounded-lg bg-sunken p-1"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        <span
          aria-hidden
          className="absolute inset-y-1 left-1 rounded-md bg-surface shadow-sm transition-transform duration-400 ease-glide"
          style={{ width: `calc((100% - 0.5rem) / ${options.length})`, transform: `translateX(${selected * 100}%)` }}
        />
        {options.map((option) => (
          <label
            key={option.value}
            className="press relative grid min-h-9 cursor-pointer place-items-center rounded-md px-2 text-center text-sm font-semibold text-muted outline-accent hover:text-ink has-checked:text-ink has-focus-visible:outline-2"
          >
            <input
              type="radio"
              name={name}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
