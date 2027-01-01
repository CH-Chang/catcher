import { platform } from './platform';

export async function measureClockOffset() {
  const sentAt = Date.now();
  try {
    const serverTime = await platform().gateway.clock.read();
    return Math.round(serverTime - (sentAt + Date.now()) / 2);
  } catch {
    return 0;
  }
}
