import { submitCode, type Run } from '@catcher/client';
import { Button } from '../../ui/Button';

export function ConfirmForm({ run }: { run: Run }) {
  const { message, purpose, queued } = run;
  const label = queued.size ? `登錄 ${queued.size} 個活動` : purpose === 'browse' ? '查詢活動' : '開始登錄';
  return (
    <div>
      <h3 className="text-xl font-bold">這家銀行不用驗證碼</h3>
      <p role={message ? 'alert' : undefined} className={`mt-2 leading-relaxed ${message ? 'text-danger' : 'text-muted'}`}>
        {message || '按下後會把你的身分證字號與生日送給銀行，並視為同意銀行的活動辦法與個資告知事項。'}
      </p>
      <Button variant="primary" onClick={() => submitCode('')} className="mt-6 w-full">
        {label}
      </Button>
    </div>
  );
}
