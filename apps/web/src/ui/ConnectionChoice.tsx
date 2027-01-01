import { useCatcher, type Connection } from '@catcher/client';
import { useId } from 'react';

const choices: { value: Connection; title: string; note: string }[] = [
  { value: 'device', title: '從這台裝置直接連線', note: '登錄資料只送到銀行，不經過伺服器。' },
  { value: 'server', title: '由伺服器代為連線', note: '登錄資料會經過伺服器轉送給銀行，伺服器不會存下來。' },
];

interface ConnectionChoiceProps {
  value: Connection | null;
  onChange: (connection: Connection) => void;
}

export function ConnectionChoice({ value, onChange }: ConnectionChoiceProps) {
  const name = useId();
  const unavailable = useCatcher((state) => state.unavailable) ?? {};
  return (
    <fieldset className="grid gap-2">
      <legend className="sr-only">連線方式</legend>
      {choices.map((choice) => (
        <label
          key={choice.value}
          className="press grid cursor-pointer grid-cols-[1rem_1fr] gap-x-3 border border-line p-4 outline-accent has-checked:border-ink has-disabled:cursor-not-allowed has-disabled:text-muted has-focus-visible:outline-2"
        >
          <input
            type="radio"
            name={name}
            checked={choice.value === value}
            disabled={choice.value in unavailable}
            onChange={() => onChange(choice.value)}
            className="peer sr-only"
          />
          <span
            aria-hidden
            className="mt-0.5 size-4 rounded-full border border-muted transition-[border] duration-200 peer-checked:border-[5px] peer-checked:border-accent"
          />
          <span>
            <span className="block font-semibold">{choice.title}</span>
            <span className="mt-1 block text-sm text-muted">{unavailable[choice.value] ?? choice.note}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
