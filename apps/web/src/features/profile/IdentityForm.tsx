import { saveIdentity, useCatcher, usePending } from '@catcher/client';
import { useState, type FormEvent } from 'react';
import { Button } from '../../ui/Button';
import { TextField } from '../../ui/Field';

const formatBirthday = (value: string) =>
  [value.slice(0, 4), value.slice(4, 6), value.slice(6, 8)].filter(Boolean).join('/');

const digitsOf = (value: string) => value.replace(/\D/g, '').slice(0, 8);

interface IdentityFormProps {
  submitLabel: string;
  onSaved?: () => void;
  onCancel?: () => void;
}

export function IdentityForm({ submitLabel, onSaved, onCancel }: IdentityFormProps) {
  const identity = useCatcher((state) => state.identity);
  const [idNumber, setIdNumber] = useState(identity?.idNumber ?? '');
  const [birthday, setBirthday] = useState(digitsOf(identity?.birthday ?? ''));
  const busy = usePending('save-identity');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const [year, month, day] = [birthday.slice(0, 4), birthday.slice(4, 6), birthday.slice(6)];
    if (await saveIdentity({ idNumber, birthday: `${year}-${month}-${day}` })) onSaved?.();
  };

  return (
    <form onSubmit={submit} className="@container">
      <div className="grid gap-5 @lg:grid-cols-2">
        <TextField
          label="身分證字號"
          value={idNumber}
          maxLength={10}
          required
          autoComplete="off"
          spellCheck={false}
          placeholder="A123456789"
          onChange={(event) => setIdNumber(event.target.value.toUpperCase())}
        />
        <TextField
          label="出生年月日"
          value={formatBirthday(birthday)}
          inputMode="numeric"
          required
          autoComplete="off"
          placeholder="1990/01/31"
          onChange={(event) => setBirthday(digitsOf(event.target.value))}
        />
      </div>
      <p className="mt-4 text-sm leading-relaxed text-muted">
        資料加密存在這台裝置，只有登錄時才會傳送給銀行，不會存進伺服器。
      </p>
      <div className="mt-5 flex justify-end gap-2">
        {onCancel && (
          <Button variant="quiet" onClick={onCancel}>
            取消
          </Button>
        )}
        <Button type="submit" variant="primary" busy={busy}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
