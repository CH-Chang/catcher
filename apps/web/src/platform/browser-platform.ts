import { createDemoConnector, demo } from '@catcher/banks/demo';
import type { Platform } from '@catcher/client';
import { createDevicePlatform } from './device-platform';
import { showNotification } from './push-reminders';

const hasDemo = import.meta.env.VITE_DEMO_BANK === 'true';

export const createBrowserPlatform = (): Platform => ({
  ...(hasDemo ? createDevicePlatform({ demo: createDemoConnector() }, [demo]) : createDevicePlatform({})),
  reminders: {
    read: async () => 'unsupported',
    enable: async () => 'unsupported',
    disable: async () => 'unsupported',
    show: showNotification,
  },
});
