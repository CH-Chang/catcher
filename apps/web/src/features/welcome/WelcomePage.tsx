import { chooseConnection, useCatcher, type Connection } from '@catcher/client';
import { useState } from 'react';
import { Brand } from '../../app/Brand';
import { BrandMark } from '../../app/BrandMark';
import { Button } from '../../ui/Button';
import { ConnectionChoice } from '../../ui/ConnectionChoice';

export function WelcomePage() {
  const unavailable = useCatcher((state) => state.unavailable) ?? {};
  const [connection, setConnection] = useState<Connection>('device' in unavailable ? 'server' : 'device');
  return (
    <main className="enter mx-auto grid min-h-dvh max-w-md content-center px-6 py-12">
      <BrandMark />
      <p className="mt-4">
        <Brand />
      </p>
      <h1 className="mt-8 text-2xl font-bold">要怎麼連到銀行？</h1>
      <p className="mt-2 mb-6 text-muted">之後可以在個人設定更改。</p>
      <ConnectionChoice value={connection} onChange={setConnection} />
      <Button variant="primary" onClick={() => chooseConnection(connection)} className="mt-6 justify-self-start">
        繼續
      </Button>
    </main>
  );
}
