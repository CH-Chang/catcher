import type { Platform } from '@catcher/client';

export const createPlatform = async (): Promise<Platform> =>
  import.meta.env.VITE_BACKEND === 'browser'
    ? (await import('./browser-platform')).createBrowserPlatform()
    : (await import('./server-platform')).createServerPlatform();
