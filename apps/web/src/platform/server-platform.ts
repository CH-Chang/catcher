import type { Platform, User } from '@catcher/client';
import { CatcherError } from '@catcher/core';
import { createConnections } from './connections';
import { createPushReminders } from './push-reminders';
import { callApi, serverGateway } from './server-api';
import { deviceVault } from './device-vault';

const loadConfig = () => callApi<{ googleClientId: string; pushKey: string; localSignIn: boolean }>('config');

let config: ReturnType<typeof loadConfig> | undefined;

const readConfig = () =>
  (config ??= loadConfig().catch((error) => {
    config = undefined;
    throw error;
  }));

const readUser = () =>
  callApi<User>('session').catch((error) => {
    if (error instanceof CatcherError && error.code === 'signed-out') return null;
    throw error;
  });

export const createServerPlatform = (): Platform => ({
  gateway: serverGateway,
  auth: {
    async restore() {
      const [{ googleClientId, localSignIn }, user] = await Promise.all([readConfig(), readUser()]);
      return { user, method: localSignIn ? { type: 'device' } : { type: 'google', clientId: googleClientId } };
    },
    signIn: (credential) => callApi<User>('session', { method: 'POST', body: JSON.stringify({ credential }) }),
    signOut: () => callApi('session', { method: 'DELETE' }),
  },
  vault: deviceVault,
  connections: createConnections({ device: '瀏覽器不允許網頁直接連到銀行，請改用 Android App。' }),
  reminders: createPushReminders(serverGateway.devices, async () => (await readConfig()).pushKey),
});
