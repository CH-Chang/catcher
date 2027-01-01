import { createConnectors } from '@catcher/banks';
import type { Platform } from '@catcher/client';
import { createDevicePlatform } from '../device-platform';
import { bankFetch } from './bank-fetch';
import { followReminders, localReminders, reminderScheduler } from './local-reminders';

export function createNativePlatform(): Platform {
  void followReminders();
  return {
    ...createDevicePlatform(createConnectors(bankFetch)),
    reminders: localReminders,
    scheduler: reminderScheduler,
  };
}
