import { clearIdentity, useCatcher, usePending } from '@catcher/client';
import type { Identity } from '@catcher/core';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { Button, IconButton } from '../../ui/Button';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { IdentityForm } from './IdentityForm';

export function IdentitySection() {
  const identity = useCatcher((state) => state.identity);
  const [editing, setEditing] = useState(false);
  const stopEditing = () => setEditing(false);
  return (
    <section aria-labelledby="identity-title" className="py-6">
      <h2 id="identity-title" className="mb-5 text-xl font-bold">
        登錄資料
      </h2>
      {identity && !editing ? (
        <IdentityCard identity={identity} onEdit={() => setEditing(true)} />
      ) : (
        <div className="enter max-w-md">
          <IdentityForm submitLabel="儲存" onSaved={stopEditing} onCancel={identity ? stopEditing : undefined} />
        </div>
      )}
    </section>
  );
}

function IdentityCard({ identity: { idNumber, birthday }, onEdit }: { identity: Identity; onEdit: () => void }) {
  const [visible, setVisible] = useState(false);
  const [clearing, setClearing] = useState(false);
  const busy = usePending('clear-identity');
  return (
    <div className="enter">
      <div className="flex items-start justify-between gap-4">
        <dl className="grid flex-1 gap-x-10 gap-y-4 sm:grid-cols-2">
          <Detail label="身分證字號" value={visible ? idNumber : `${idNumber.slice(0, 3)}＊＊＊＊${idNumber.slice(-3)}`} />
          <Detail label="出生年月日" value={visible ? birthday.replaceAll('-', '/') : '＊＊＊＊/＊＊/＊＊'} />
        </dl>
        <IconButton aria-label={visible ? '隱藏登錄資料' : '顯示登錄資料'} onClick={() => setVisible(!visible)}>
          {visible ? <EyeOff size={20} /> : <Eye size={20} />}
        </IconButton>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-muted">加密存在這台裝置，換裝置要重新填寫。</p>
      <div className="mt-5 flex gap-2">
        <Button onClick={onEdit}>修改</Button>
        <Button variant="quiet" onClick={() => setClearing(true)}>
          清除
        </Button>
      </div>
      <ConfirmDialog
        open={clearing}
        title="清除登錄資料？"
        description="清除後，下次登錄要重新填寫身分證字號和生日。"
        confirmLabel="清除資料"
        busy={busy}
        onConfirm={async () => (await clearIdentity()) && setClearing(false)}
        onClose={() => setClearing(false)}
      />
    </div>
  );
}

const Detail = ({ label, value }: { label: string; value: string }) => (
  <div>
    <dt className="text-sm text-muted">{label}</dt>
    <dd key={value} className="enter mt-1 text-lg font-bold tabular-nums">
      {value}
    </dd>
  </div>
);
