import type { Platform } from '@catcher/client';

export async function createPlatform(): Promise<Platform> {
  if (import.meta.env.VITE_BACKEND === 'native') return (await import('./native/native-platform')).createNativePlatform();
  if (import.meta.env.VITE_BACKEND === 'browser') return (await import('./browser-platform')).createBrowserPlatform();
  return (await import('./server-platform')).createServerPlatform();
}
