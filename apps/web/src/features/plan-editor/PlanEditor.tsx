import { removePlan, savePlan, useCatcher, usePending } from '@catcher/client';
import { isPattern, type Plan, type PlanInput } from '@catcher/core';
import { useState, type FormEvent } from 'react';
import { BankLogo } from '../../ui/BankLogo';
import { Button } from '../../ui/Button';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { Dialog } from '../../ui/Dialog';
import { Field, TextField } from '../../ui/Field';
import { Segmented } from '../../ui/Segmented';
import { Select } from '../../ui/Select';
import { OpeningFields } from './OpeningFields';

interface PlanEditorProps {
  target: Plan | 'new' | null;
  onClose: () => void;
}

const reminders = [3, 5, 10, 15].map((value) => ({ value, label: `開放前 ${value} 分鐘` }));
const invalidPattern = '格式不正確，請檢查括號或特殊符號';

export const PlanEditor = ({ target, onClose }: PlanEditorProps) => (
  <Dialog open={target !== null} title={target === 'new' ? '新增活動' : '編輯活動'} onClose={onClose}>
    {target && <PlanForm plan={target === 'new' ? null : target} onClose={onClose} />}
  </Dialog>
);

function PlanForm({ plan, onClose }: { plan: Plan | null; onClose: () => void }) {
  const banks = useCatcher((state) => state.banks);
  const [input, setInput] = useState<PlanInput>(
    plan ?? {
      bankId: banks[0]?.id ?? '',
      name: '',
      filter: { include: '', exclude: '' },
      opening: { type: 'monthly', days: [1], time: '10:00' },
      remindMinutes: 5,
    },
  );
  const [scope, setScope] = useState<'all' | 'match'>(input.filter.include || input.filter.exclude ? 'match' : 'all');
  const [removing, setRemoving] = useState(false);
  const saving = usePending('save-plan');
  const isRemoving = usePending(`remove-plan:${plan?.id}`);
  const assisted = banks.find(({ id }) => id === input.bankId)?.assisted;
  const { include, exclude } = input.filter;
  const change = (patch: Partial<PlanInput>) => setInput({ ...input, ...patch });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const filter = assisted && scope === 'match' ? input.filter : { include: '', exclude: '' };
    if (await savePlan({ ...input, filter })) onClose();
  };

  const remove = async () => {
    if (!plan || !(await removePlan(plan.id))) return;
    setRemoving(false);
    onClose();
  };

  return (
    <form onSubmit={submit} className="grid gap-5">
      <Field
        label="銀行"
        hint={assisted ? '可以在這裡輸入驗證碼並自動送出。' : '時間到會提醒你，並開啟銀行的官方登錄頁。'}
      >
        {(ids) => (
          <Select
            {...ids}
            value={input.bankId}
            onChange={(bankId) => change({ bankId })}
            options={banks.map((bank) => ({
              value: bank.id,
              label: bank.name,
              icon: <BankLogo bank={bank} className="size-6" />,
            }))}
          />
        )}
      </Field>
      <TextField
        label="活動名稱"
        value={input.name}
        maxLength={80}
        required
        placeholder="例如：日本旅遊加碼"
        onChange={(event) => change({ name: event.target.value })}
      />
      <OpeningFields opening={input.opening} onChange={(opening) => change({ opening })} />
      {input.opening.type !== 'always' && (
        <Field label="提醒時間">
          {(ids) => (
            <Select {...ids} value={input.remindMinutes} onChange={(remindMinutes) => change({ remindMinutes })} options={reminders} />
          )}
        </Field>
      )}
      {assisted && (
        <Segmented
          label="要登錄哪些活動"
          value={scope}
          onChange={setScope}
          options={[
            { value: 'all', label: '全部登錄' },
            { value: 'match', label: '依名稱篩選' },
          ]}
        />
      )}
      {assisted && scope === 'match' && (
        <div className="enter grid gap-5">
          <TextField
            label="名稱包含"
            value={include}
            maxLength={200}
            placeholder="日本|旅遊"
            hint="用 | 隔開多個關鍵字，也可以寫正規表示式。"
            error={isPattern(include) ? undefined : invalidPattern}
            onChange={(event) => change({ filter: { include: event.target.value, exclude } })}
          />
          <TextField
            label="排除"
            value={exclude}
            maxLength={200}
            placeholder="分期|保費"
            error={isPattern(exclude) ? undefined : invalidPattern}
            onChange={(event) => change({ filter: { include, exclude: event.target.value } })}
          />
        </div>
      )}
      <div className="mt-2 flex items-center justify-between gap-2">
        {plan ? (
          <Button variant="quiet" onClick={() => setRemoving(true)}>
            刪除
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" variant="primary" busy={saving}>
          {plan ? '儲存變更' : '加入時刻表'}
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
