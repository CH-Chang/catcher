import { registerPlugin } from '@capacitor/core';
import { Haptics } from '@capacitor/haptics';
import { createConnectors } from '@catcher/banks';
import type { Platform } from '@catcher/client';
import { createDevicePlatform, deviceUser } from '../device-platform';
import { createBankFetch, type SendToBank } from './bank-fetch';
import { nativeBattery } from './native-battery';
import { nativeCodeReader } from './native-code-reader';
import { createSecureStorage, createSecureVault, type SecureStore } from './secure-store';
import { followNotices, nativeReminders, nativeScheduler } from './native-background';
import { nativeUpdates } from './native-updates';

const secureStore = registerPlugin<SecureStore>('SecureStore');
const bankHttp = registerPlugin<{ send: SendToBank }>('BankHttp');

export function createNativePlatform(): Platform {
  followNotices();
  void Haptics.selectionStart();
  const device = createDevicePlatform(
    createConnectors(createBankFetch(bankHttp.send)),
    createSecureStorage(secureStore),
    createSecureVault(secureStore),
  );
  return {
    ...device,
    auth: { ...device.auth, restore: async () => ({ user: deviceUser, method: null }) },
    ...nativeCodeReader,
    reminders: nativeReminders,
    scheduler: nativeScheduler,
    updates: nativeUpdates,
    tick: () => void Haptics.selectionChanged(),
    battery: nativeBattery,
  };
}
