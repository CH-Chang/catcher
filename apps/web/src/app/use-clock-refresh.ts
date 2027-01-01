import { refreshClock } from '@catcher/client';
import { useEffect } from 'react';

const interval = 10 * 60_000;

export function useClockRefresh() {
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) void refreshClock();
    };
    refresh();
    const timer = setInterval(refresh, interval);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
}
