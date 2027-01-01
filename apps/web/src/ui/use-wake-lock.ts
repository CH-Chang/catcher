import { useEffect } from 'react';

export function useWakeLock() {
  useEffect(() => {
    let active = true;
    let lock: WakeLockSentinel | undefined;
    const acquire = async () => {
      if (document.hidden || !navigator.wakeLock) return;
      const acquired = await navigator.wakeLock.request('screen').catch(() => undefined);
      if (active) lock = acquired;
      else void acquired?.release();
    };
    void acquire();
    document.addEventListener('visibilitychange', acquire);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', acquire);
      void lock?.release();
    };
  }, []);
}
