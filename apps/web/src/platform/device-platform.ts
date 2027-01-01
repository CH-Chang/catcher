import { banks } from '@catcher/banks';
import { createDemoConnector, demo } from '@catcher/banks/demo';
import type { Platform, User } from '@catcher/client';
import { createGateway, noSeal, type BankConnectors } from '@catcher/core';
import { createKeyValueRepositories, type KeyValueStorage } from '@catcher/storage/key-value';
import { deviceVault } from './device-vault';

const hasDemo = import.meta.env.VITE_DEMO_BANK === 'true';
const sessionKey = 'catcher:session';
export const deviceUser: User = { id: 'device', name: '這台裝置', email: '', picture: '' };

export const createDevicePlatform = (
  connectors: BankConnectors,
  storage: KeyValueStorage = localStorage,
  vault: Platform['vault'] = deviceVault,
): Pick<Platform, 'gateway' | 'auth' | 'vault'> => ({
  gateway: createGateway(
    {
      repositories: createKeyValueRepositories(storage),
      banks: hasDemo ? [demo, ...banks] : banks,
      connectors: hasDemo ? { ...connectors, demo: createDemoConnector() } : connectors,
      seal: noSeal,
      createId: () => crypto.randomUUID(),
      now: () => new Date(),
    },
    deviceUser.id,
  ),
  auth: {
    restore: async () => ({ user: localStorage.getItem(sessionKey) ? deviceUser : null, method: { type: 'device' } }),
    signIn: async () => {
      localStorage.setItem(sessionKey, deviceUser.id);
      return deviceUser;
    },
    signOut: async () => localStorage.removeItem(sessionKey),
  },
  vault,
});
