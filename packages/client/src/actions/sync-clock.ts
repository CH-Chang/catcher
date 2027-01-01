import { synchronizeClock } from '../clock';
import { track } from '../feedback';

export const syncClock = () => track('sync-clock', synchronizeClock);
