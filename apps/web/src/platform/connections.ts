import type { Connection, Platform } from '@catcher/client';

type Connections = NonNullable<Platform['connections']>;

const key = 'catcher:connection';

export const createConnections = (unavailable: Connections['unavailable']): Connections => ({
  unavailable,
  read: () => localStorage.getItem(key) as Connection | null,
  choose: (connection) => localStorage.setItem(key, connection),
});
