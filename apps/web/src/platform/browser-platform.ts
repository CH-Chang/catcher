import { createDemoConnector, demo } from '@catcher/banks/demo';
import type { Platform } from '@catcher/client';
import { createConnections } from './connections';
import { createDevicePlatform } from './device-platform';
import { showNotification } from './push-reminders';

const hasDemo = import.meta.env.VITE_DEMO_BANK === 'true';

export const createBrowserPlatform = (): Platform => ({
  ...(hasDemo ? createDevicePlatform({ demo: createDemoConnector() }, [demo]) : createDevicePlatform({})),
  connections: createConnections({ server: '這個版本沒有連到伺服器。' }),
  reminders: {
    read: async () => 'unsupported',
    enable: async () => 'unsupported',
    disable: async () => 'unsupported',
    show: showNotification,
  },
});
