import { toCatcherError } from '@catcher/core';
import { signedOutState, useCatcher, type Toast } from './store';

let lastToast = 0;

export function showToast(tone: Toast['tone'], message: string) {
  lastToast += 1;
  useCatcher.setState({ toast: { id: lastToast, tone, message } });
}

const setPending = (key: string, active: boolean) =>
  useCatcher.setState(({ pending }) => {
    const next = new Set(pending);
    if (active) next.add(key);
    else next.delete(key);
    return { pending: next };
  });

export async function track(key: string, task: () => Promise<void>) {
  if (useCatcher.getState().pending.has(key)) return false;
  setPending(key, true);
  try {
    await task();
    return true;
  } catch (error) {
    const { code, message } = toCatcherError(error);
    if (code === 'signed-out') useCatcher.setState({ ...signedOutState, status: 'signed-out' });
    showToast('error', message);
    return false;
  } finally {
    setPending(key, false);
  }
}
