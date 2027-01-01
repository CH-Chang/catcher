import { signIn, useCatcher, usePending } from '@catcher/client';
import { useEffect, useRef, useState } from 'react';
import { Brand } from '../../app/Brand';
import { BrandMark } from '../../app/BrandMark';
import { renderGoogleButton } from '../../platform/google-button';
import { Button } from '../../ui/Button';
import { Progress } from '../../ui/Progress';

const sample = [
  { time: '10:00', day: '20 日', name: '電器分期加碼', bank: '聯邦銀行' },
  { time: '15:00', day: '1、11、21 日', name: '日系餐飲回饋', bank: '第一銀行' },
  { time: '17:00', day: '25 日', name: '海外旅遊滿額禮', bank: '玉山銀行' },
];

export function SignInPage() {
  const method = useCatcher((state) => state.method);
  return (
    <main className="mx-auto grid min-h-dvh max-w-5xl content-center gap-12 px-6 py-12 md:grid-cols-2 md:items-center md:gap-20">
      <div className="enter">
        <BrandMark />
        <p className="mt-4">
          <Brand />
        </p>
        <h1 className="mt-8 text-3xl leading-snug font-bold text-balance">
          活動幾點開放登錄，
          <br />
          都排在一張時刻表上
        </h1>
        <p className="mt-4 max-w-sm leading-relaxed text-muted">
          開放前幾分鐘提醒你，驗證碼自動填入，時間一到自動送出，銀行塞車時也會繼續重試。
        </p>
        <div className="mt-8 min-h-12">
          {method?.type === 'google' ? <GoogleSignIn clientId={method.clientId} /> : <DeviceSignIn />}
        </div>
      </div>
      <ol aria-hidden className="stagger divide-y divide-line border-t-2 border-b border-t-ink border-b-line">
        {sample.map(({ time, day, name, bank }) => (
          <li key={time} className="grid grid-cols-[6.5rem_1fr] items-center gap-4 py-5">
            <span>
              <span className="block font-figure text-2xl font-bold">{time}</span>
              <span className="text-sm text-muted">{day}</span>
            </span>
            <span>
              <span className="block font-semibold">{name}</span>
              <span className="text-sm text-muted">{bank}</span>
            </span>
          </li>
        ))}
      </ol>
    </main>
  );
}

const DeviceSignIn = () => (
  <Button variant="primary" busy={usePending('sign-in')} onClick={() => signIn()}>
    在這台裝置使用
  </Button>
);

function GoogleSignIn({ clientId }: { clientId: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const busy = usePending('sign-in');

  useEffect(() => {
    let active = true;
    setFailed(false);
    renderGoogleButton(container.current!, clientId, signIn).catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [clientId, attempt]);

  return (
    <div className="w-70">
      <div ref={container} inert={busy} className={`min-h-11 transition-opacity ${busy ? 'opacity-50' : ''}`} />
      <Progress active={busy} className="mt-2" />
      {failed && (
        <p role="alert" className="text-sm text-danger">
          無法載入 Google 登入。
          <button type="button" onClick={() => setAttempt(attempt + 1)} className="press font-semibold underline">
            再試一次
          </button>
        </p>
      )}
    </div>
  );
}
