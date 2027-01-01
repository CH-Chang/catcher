import { sleep } from '@catcher/core';
import { platform } from '../platform';
import { useCatcher } from '../store';

const checkInterval = 15 * 60_000;
const retryDelays = [0, 3_000, 10_000, 30_000];

let nextCheckAt = 0;

export async function offerUpdate() {
  const { updates } = platform();
  if (!updates || Date.now() < nextCheckAt) return;
  nextCheckAt = Date.now() + checkInterval;
  for (const delay of retryDelays) {
    try {
      await sleep(delay);
      const version = await updates.find();
      if (version && version !== useCatcher.getState().update?.version) {
        useCatcher.setState({ update: { version, isOpen: true, progress: null } });
      }
      return;
    } catch {
      continue;
    }
  }
  nextCheckAt = 0;
}
