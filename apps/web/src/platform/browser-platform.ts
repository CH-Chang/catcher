import { banks } from '@catcher/banks';
import { createDemoConnector, demo } from '@catcher/banks/demo';
import type { Platform, User } from '@catcher/client';
import { createGateway, noSeal } from '@catcher/core';
import { createKeyValueRepositories } from '@catcher/storage/key-value';
import { deviceVault } from './device-vault';
import { showNotification } from './push-reminders';

const hasDemo = import.meta.env.VITE_DEMO_BANK === 'true';
const sessionKey = 'catcher:session';
const user: User = { id: 'device', name: '這台裝置', email: '', picture: '' };

export const createBrowserPlatform = (): Platform => ({
  gateway: createGateway(
    {
      repositories: createKeyValueRepositories(localStorage),
      banks: hasDemo ? [demo, ...banks] : banks,
      connectors: hasDemo ? { demo: createDemoConnector() } : {},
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
  reminders: {
    read: async () => 'unsupported',
    enable: async () => 'unsupported',
    disable: async () => 'unsupported',
    show: showNotification,
  },
});
