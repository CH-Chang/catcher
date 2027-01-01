import { currentTime } from '@catcher/client';
import { useEffect, useState } from 'react';

const second = 1_000;

export function useNow() {
  const [now, setNow] = useState(currentTime);
  useEffect(() => {
    const timer = setTimeout(() => setNow(currentTime()), second - (currentTime() % second));
    return () => clearTimeout(timer);
  }, [now]);
  return new Date(now);
}
