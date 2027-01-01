import { banks } from '@catcher/banks';
import type { Platform, User } from '@catcher/client';
import { createGateway, noSeal, type BankConnectors, type BankInfo } from '@catcher/core';
import { createKeyValueRepositories } from '@catcher/storage/key-value';
import { deviceVault } from './device-vault';

const sessionKey = 'catcher:session';
const user: User = { id: 'device', name: '這台裝置', email: '', picture: '' };

export const createDevicePlatform = (
  connectors: BankConnectors,
  extraBanks: readonly BankInfo[] = [],
): Pick<Platform, 'gateway' | 'auth' | 'vault'> => ({
  gateway: createGateway(
    {
      repositories: createKeyValueRepositories(localStorage),
      banks: [...extraBanks, ...banks],
      connectors,
      seal: noSeal,
      createId: () => crypto.randomUUID(),
      now: () => new Date(),
    },
    user.id,
  ),
  auth: {
    restore: async () => ({ user: localStorage.getItem(sessionKey) ? user : null, method: { type: 'device' } }),
    signIn: async () => {
      localStorage.setItem(sessionKey, user.id);
      return user;
    },
    signOut: async () => localStorage.removeItem(sessionKey),
  },
  vault: deviceVault,
});
