import { platform } from './platform';
import { useCatcher } from './store';

const sampleCount = 4;

async function sampleClock() {
  const sentAt = Date.now();
  const serverTime = await platform().gateway.clock.read();
  const receivedAt = Date.now();
  return { offset: Math.round(serverTime - (sentAt + receivedAt) / 2), accuracy: Math.ceil((receivedAt - sentAt) / 2) };
}

export async function synchronizeClock() {
  let best = await sampleClock();
  for (let count = 1; count < sampleCount; count += 1) {
    const sample = await sampleClock();
    if (sample.accuracy < best.accuracy) best = sample;
  }
  useCatcher.setState({ clock: best });
}

export const currentTime = () => Date.now() + useCatcher.getState().clock.offset;
