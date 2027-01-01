import { refreshCode, submitCode, type Run } from '@catcher/client';
import { recognitionLimit, type Challenge } from '@catcher/core';
import { RefreshCw } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Button, IconButton } from '../../ui/Button';
import { formatRemaining } from '../../ui/format';
import { useNow } from '../../ui/use-now';

interface CodeFormProps {
  run: Run;
  challenge: Challenge;
}

export function CodeForm({ run: { awaiting, codeMisses, message, queued, submitted, suggestedCode }, challenge }: CodeFormProps) {
  const [typed, setTyped] = useState<string | null>(null);
  const code = typed ?? suggestedCode;
  const [campaign] = awaiting;
  const total = submitted.length + awaiting.length;
  const now = useNow();
  const remaining = new Date(challenge.expiresAt).getTime() - now.getTime();
  const needsRefresh = remaining <= 0 && !document.hidden;

  useEffect(() => {
    if (needsRefresh) void refreshCode();
  }, [needsRefresh]);

  const readyCode = codeMisses < recognitionLimit && typed === null ? suggestedCode : '';

  useEffect(() => {
    if (readyCode) void submitCode(readyCode);
  }, [readyCode]);

  const enter = (value: string) => {
    const next = value.replace(/\W/g, '').slice(0, challenge.length);
    setTyped(next);
    if (next.length === challenge.length) void submitCode(next);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (code) void submitCode(code);
  };

  return (
    <form onSubmit={submit}>
      {campaign && (
        <div className="mb-5">
          <h3 className="text-xl font-bold">{campaign.name}</h3>
          <p className="mt-1.5 text-muted">
            {total > 1 ? `第 ${total - awaiting.length + 1} 個，共 ${total} 個，` : ''}這家銀行每個活動要各輸入一次驗證碼。
          </p>
        </div>
      )}
      <div className="flex items-center gap-2">
        <img src={challenge.image} alt="銀行驗證碼" className="h-16 rounded-lg border border-line bg-white object-contain" />
        <IconButton aria-label="換一張驗證碼" onClick={refreshCode}>
          <RefreshCw size={18} />
        </IconButton>
      </div>
      <label htmlFor="code" className="mt-5 mb-1.5 block text-sm font-semibold">
        輸入圖中的 {challenge.length} 碼
      </label>
      <input
        id="code"
        autoFocus
        inputMode="numeric"
        autoComplete="off"
        value={code}
        aria-describedby="code-note"
        onChange={(event) => enter(event.target.value)}
        className={`field h-16 text-center font-figure text-3xl font-bold tracking-[0.5em] tabular-nums ${message ? 'shake' : ''}`}
      />
      <p id="code-note" role={message ? 'alert' : undefined} className={`mt-1.5 text-sm ${message ? 'text-danger' : 'text-muted'}`}>
        {(message && `${message}，請重新輸入驗證碼`) ||
          `驗證碼填好會自動${campaign ? '登錄' : queued.size ? `登錄 ${queued.size} 個活動` : '送出'}，並視為同意銀行的活動辦法與個資告知事項。`}
      </p>
      <div className="mt-6 flex items-center justify-between">
        <span className="text-sm text-muted tabular-nums">{formatRemaining(remaining)} 後更換驗證碼</span>
        <Button type="submit" variant="primary" disabled={!code}>
          送出
        </Button>
      </div>
    </form>
  );
}
