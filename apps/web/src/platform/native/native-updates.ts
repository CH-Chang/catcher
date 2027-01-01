import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { AppUpdates } from '@catcher/client';
import { CatcherError } from '@catcher/core';

interface AppUpdatePlugin {
  read(): Promise<{ version: string }>;
  find(): Promise<{ version?: string }>;
  install(): Promise<void>;
  addListener(name: 'progress', listener: (event: { percent: number }) => void): Promise<PluginListenerHandle>;
}

const plugin = registerPlugin<AppUpdatePlugin>('AppUpdate');

const explain = (error: Error): never => {
  throw new CatcherError('unexpected', error.message);
};

export const nativeUpdates: AppUpdates = {
  read: async () => (await plugin.read()).version,
  find: async () => (await plugin.find().catch(explain)).version ?? null,
  async install(onProgress) {
    const listener = await plugin.addListener('progress', ({ percent }) => onProgress(percent));
    try {
      await plugin.install().catch(explain);
    } finally {
      await listener.remove();
    }
  },
};
