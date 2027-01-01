import { createConnectors } from '@catcher/banks';
import type { Platform } from '@catcher/client';
import { createDevicePlatform } from '../device-platform';
import { askHost, tellHost } from './background-host';
import { createBankFetch } from './bank-fetch';
import { createSecureStorage, createSecureVault, type SecureStore } from './secure-store';
import { toPng, toReadable } from './to-png';
import { toNativeWakeUps } from './native-background';

const secureStore: SecureStore = {
  read: (entry) => askHost('read', entry),
  write: (entry) => askHost('write', entry),
  remove: (entry) => askHost('remove', entry),
};

const answerTime = 15 * 60_000;

export const createBackgroundPlatform = (): Platform => ({
  ...createDevicePlatform(
    createConnectors(createBankFetch((request) => askHost('send', request))),
    createSecureStorage(secureStore),
    createSecureVault(secureStore),
  ),
  prepareCodeReader: () => askHost('prepareCodeReader', {}),
  readCode: async (image) => askHost('readCode', { image: await toReadable(image) }),
  reminders: {
    read: async () => 'on',
    enable: async () => 'on',
    disable: async () => 'on',
    show: (title, body, planId) => tellHost('show', { title, body, planId }),
  },
  scheduler: {
    sync: (wakeUps) => askHost('sync', { wakeUps: toNativeWakeUps(wakeUps) }),
    sleep: (milliseconds, signal) => askHost('sleep', { milliseconds: Math.max(0, Math.ceil(milliseconds)) }, signal),
    async askCode({ plan, challenge, campaign, signal }) {
      const question = askHost<string>(
        'askCode',
        {
          planId: plan.id,
          title: `${plan.name}需要驗證碼`,
          body: campaign?.name ?? '輸入後會自動登錄。',
          hint: `${challenge.length} 碼`,
          image: await toPng(challenge.image),
        },
        signal,
      );
      return Promise.race([question, askHost('sleep', { milliseconds: answerTime }, signal).then(() => null)]);
    },
  },
});
