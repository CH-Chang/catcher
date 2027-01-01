import { browseCampaigns, changeDraft, closeEditor, removePlan, savePlan, useCatcher, usePending } from '@catcher/client';
import type { PlanInput } from '@catcher/core';
import { ListChecks } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { BankLogo } from '../../ui/BankLogo';
import { Button } from '../../ui/Button';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { Dialog } from '../../ui/Dialog';
import { Field, TextField } from '../../ui/Field';
import { Select } from '../../ui/Select';
import { FilterFields } from './FilterFields';
import { BackgroundSwitch } from './BackgroundSwitch';
import { OpeningFields } from './OpeningFields';

const reminders = [3, 5, 10, 15].map((value) => ({ value, label: `開放前 ${value} 分鐘` }));

export function PlanEditor() {
  const draft = useCatcher((state) => state.draft);
  return (
    <Dialog open={draft !== null} title={draft?.id ? '編輯活動' : '新增活動'} onClose={closeEditor}>
      {draft && <PlanForm draft={draft} />}
    </Dialog>
  );
}

function PlanForm({ draft }: { draft: PlanInput }) {
  const banks = useCatcher((state) => state.banks);
  const [removing, setRemoving] = useState(false);
  const saving = usePending('save-plan');
  const isRemoving = usePending(`remove-plan:${draft.id}`);
  const bank = banks.find(({ id }) => id === draft.bankId);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void savePlan(bank?.assisted ? draft : { ...draft, filter: { include: '', exclude: '' } });
  };

  const remove = async () => {
    if (!draft.id || !(await removePlan(draft.id))) return;
    setRemoving(false);
    closeEditor();
  };

  return (
    <form onSubmit={submit} className="grid gap-5">
      <Field
        label="銀行"
        hint={bank?.assisted ? '可以在這裡查詢並登錄，驗證碼會自動填入。' : '時間到會提醒你，並開啟銀行的官方登錄頁。'}
      >
        {(ids) => (
          <Select
            {...ids}
            value={draft.bankId}
            onChange={(bankId) => changeDraft({ bankId })}
            options={banks.map((option) => ({
              value: option.id,
              label: option.name,
              icon: <BankLogo bank={option} className="size-6" />,
            }))}
          />
        )}
      </Field>
      {!draft.id && bank?.presets && (
        <div role="group" aria-label="常見活動" className="enter">
          <p className="mb-1.5 text-sm font-semibold">常見活動</p>
          <div className="flex flex-wrap gap-2">
            {bank.presets.map((preset) => (
              <Button key={preset.name} onClick={() => changeDraft(preset)}>
                {preset.name}
              </Button>
            ))}
          </div>
        </div>
      )}
      {bank?.assisted && (
        <Button onClick={() => browseCampaigns(bank)} className="enter w-full">
          <ListChecks size={18} aria-hidden />
          查詢目前的活動
        </Button>
      )}
      <TextField
        label="活動名稱"
        value={draft.name}
        maxLength={80}
        required
        placeholder="例如：日本旅遊加碼"
        onChange={(event) => changeDraft({ name: event.target.value })}
      />
      <OpeningFields opening={draft.opening} onChange={(opening) => changeDraft({ opening })} />
      {draft.opening.type !== 'always' && (
        <Field label="提醒時間">
          {(ids) => (
            <Select
              {...ids}
              value={draft.remindMinutes}
              onChange={(remindMinutes) => changeDraft({ remindMinutes })}
              options={reminders}
            />
          )}
        </Field>
      )}
      {bank?.assisted && <FilterFields bankId={bank.id} filter={draft.filter} onChange={(filter) => changeDraft({ filter })} />}
      {draft.opening.type !== 'always' && <BackgroundSwitch />}
      <div className="mt-2 flex items-center justify-between gap-2">
        {draft.id ? (
          <Button variant="quiet" onClick={() => setRemoving(true)}>
            刪除
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" variant="primary" busy={saving}>
          {draft.id ? '儲存變更' : '加入時刻表'}
        </Button>
      </div>
      <ConfirmDialog
        open={removing}
        title="刪除這個活動？"
        description="刪除後不會再提醒，已經完成的登錄紀錄會保留。"
        confirmLabel="刪除活動"
        busy={isRemoving}
        onConfirm={remove}
        onClose={() => setRemoving(false)}
      />
    </form>
  );
}
