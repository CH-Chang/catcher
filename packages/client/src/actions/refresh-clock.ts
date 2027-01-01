import { synchronizeClock } from '../clock';

export const refreshClock = () => synchronizeClock().catch(() => undefined);
