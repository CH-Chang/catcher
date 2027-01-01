import { createConnectors } from '@catcher/banks';
import type { Platform } from '@catcher/client';
import { createConnections } from '../connections';
import { createDevicePlatform } from '../device-platform';
import { bankFetch } from './bank-fetch';
import { followReminders, localReminders, reminderScheduler } from './local-reminders';

export function createNativePlatform(): Platform {
  void followReminders();
  return {
    ...createDevicePlatform(createConnectors(bankFetch)),
    connections: createConnections({ server: '伺服器還沒有開放 App 登入。' }),
    reminders: localReminders,
    scheduler: reminderScheduler,
  };
}
