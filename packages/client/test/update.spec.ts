import { CatcherError } from '@catcher/core';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { checkUpdate, configurePlatform, installUpdate, offerUpdate, postponeUpdate, useCatcher, type Platform } from '../src';

const find = vi.fn<() => Promise<string | null>>();
const install = vi.fn<(onProgress: (percent: number) => void) => Promise<void>>();
let now = Date.parse('2027-01-01T00:00:00Z');

beforeEach(() => {
  vi.useFakeTimers({ now: (now += 24 * 60 * 60_000) });
  find.mockReset().mockResolvedValue('1.1.0');
  install.mockReset();
  useCatcher.setState({ update: null, toast: null });
  configurePlatform({ updates: { read: async () => '1.0.0', find, install } } as Partial<Platform> as Platform);
});

afterEach(() => vi.useRealTimers());

const settle = () => vi.advanceTimersByTimeAsync(60_000);

it('offers a new version and does not repeat it after it is postponed', async () => {
  void offerUpdate();
  await settle();
  expect(useCatcher.getState().update).toEqual({ version: '1.1.0', isOpen: true, progress: null });
  postponeUpdate();
  await vi.advanceTimersByTimeAsync(15 * 60_000);
  void offerUpdate();
  await settle();
  expect(find).toHaveBeenCalledTimes(2);
  expect(useCatcher.getState().update?.isOpen).toBe(false);
});

it('checks at most once every fifteen minutes', async () => {
  void offerUpdate();
  void offerUpdate();
  await settle();
  expect(find).toHaveBeenCalledTimes(1);
});

it('retries quietly when the phone has no connection yet', async () => {
  find.mockRejectedValueOnce(new Error('offline'));
  void offerUpdate();
  await settle();
  expect(useCatcher.getState()).toMatchObject({ update: { version: '1.1.0' }, toast: null });
});

it('opens a postponed version again when checked by hand', async () => {
  await checkUpdate();
  postponeUpdate();
  await checkUpdate();
  expect(useCatcher.getState().update?.isOpen).toBe(true);
});

it('says so when the app is up to date', async () => {
  find.mockResolvedValue(null);
  await checkUpdate();
  expect(useCatcher.getState()).toMatchObject({ update: null, toast: { tone: 'success', message: '已經是最新版本' } });
});

it('shows the progress, stays open while downloading, and explains a failure', async () => {
  await checkUpdate();
  install.mockImplementation(async (onProgress) => {
    onProgress(40);
    postponeUpdate();
    expect(useCatcher.getState().update).toMatchObject({ isOpen: true, progress: 40 });
    throw new CatcherError('unexpected', '下載更新失敗，請稍後再試');
  });
  await installUpdate();
  expect(useCatcher.getState()).toMatchObject({
    update: { isOpen: true, progress: null },
    toast: { tone: 'error', message: '下載更新失敗，請稍後再試' },
  });
});
