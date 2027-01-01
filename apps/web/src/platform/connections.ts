import type { Connection, Platform } from '@catcher/client';

const key = 'catcher:connection';

export const createConnections = (unavailable: Platform['connections']['unavailable']): Platform['connections'] => ({
  unavailable,
  read: () => localStorage.getItem(key) as Connection | null,
  choose: (connection) => localStorage.setItem(key, connection),
});
