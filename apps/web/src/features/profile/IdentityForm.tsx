import { saveIdentity, useCatcher, usePending } from '@catcher/client';
import { useState, type FormEvent } from 'react';
import { Button } from '../../ui/Button';
import { DateField } from '../../ui/DateField';
import { TextField } from '../../ui/Field';

interface IdentityFormProps {
  submitLabel: string;
  onSaved?: () => void;
  onCancel?: () => void;
}

export function IdentityForm({ submitLabel, onSaved, onCancel }: IdentityFormProps) {
  const identity = useCatcher((state) => state.identity);
  const [idNumber, setIdNumber] = useState(identity?.idNumber ?? '');
  const [birthday, setBirthday] = useState(identity?.birthday.replaceAll('-', '') ?? '');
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
        <DateField label="出生年月日" value={birthday} placeholder="1990/01/31" initial="19900101" onChange={setBirthday} />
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
