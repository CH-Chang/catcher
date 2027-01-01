import { beforeEach, expect, it, vi } from 'vitest';
import {
  checkBattery,
  closeBatteryAdvice,
  configurePlatform,
  offerBatteryAdvice,
  openAutoStartSettings,
  relaxBattery,
  useCatcher,
  type BatteryState,
  type Platform,
} from '../src';

const limited = { isLimited: true, needsAutoStart: false };
const free = { isLimited: false, needsAutoStart: false };
const read = vi.fn<() => Promise<BatteryState>>();
const relax = vi.fn<() => Promise<BatteryState>>();
const openSettings = vi.fn<() => Promise<BatteryState>>();
let hasSeen = false;

beforeEach(() => {
  vi.resetAllMocks();
  hasSeen = false;
  useCatcher.setState({ battery: null, reminders: 'on', toast: null });
  const battery = { read, relax, openSettings, hasSeenAdvice: () => hasSeen, rememberAdvice: () => void (hasSeen = true) };
  configurePlatform({ battery } as Partial<Platform> as Platform);
});

const isOpen = () => useCatcher.getState().battery?.isOpen;

it('advises on every start while the phone limits the app', async () => {
  read.mockResolvedValue(limited);
  await offerBatteryAdvice();
  expect(isOpen()).toBe(true);
  closeBatteryAdvice();
  expect(isOpen()).toBe(false);
  await offerBatteryAdvice();
  expect(isOpen()).toBe(true);
});

it('stays quiet when nothing is limited or background runs are off', async () => {
  read.mockResolvedValue(free);
  await offerBatteryAdvice();
  expect(isOpen()).toBe(false);
  read.mockResolvedValue(limited);
  useCatcher.setState({ reminders: 'off' });
  await offerBatteryAdvice();
  expect(isOpen()).toBe(false);
});

it('mentions auto-start only once because it cannot be detected', async () => {
  read.mockResolvedValue({ isLimited: false, needsAutoStart: true });
  openSettings.mockResolvedValue({ isLimited: false, needsAutoStart: true });
  await offerBatteryAdvice();
  expect(isOpen()).toBe(true);
  await openAutoStartSettings();
  await offerBatteryAdvice();
  expect(isOpen()).toBe(false);
});

it('closes after the limit is lifted, and stays open when the user declines', async () => {
  read.mockResolvedValue(limited);
  await offerBatteryAdvice();
  relax.mockResolvedValueOnce(limited);
  await relaxBattery();
  expect(useCatcher.getState()).toMatchObject({ battery: { isOpen: true }, toast: null });
  relax.mockResolvedValueOnce(free);
  await relaxBattery();
  expect(useCatcher.getState()).toMatchObject({ battery: { isOpen: false }, toast: { tone: 'success' } });
});

it('notices a limit lifted in the settings and ignores a failed check', async () => {
  read.mockResolvedValueOnce(limited);
  await offerBatteryAdvice();
  read.mockRejectedValueOnce(new Error('unavailable'));
  await checkBattery();
  expect(isOpen()).toBe(true);
  read.mockResolvedValueOnce(free);
  await checkBattery();
  expect(isOpen()).toBe(false);
});
