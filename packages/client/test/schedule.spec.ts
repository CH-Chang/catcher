import { createGateway, noSeal, sleep, type BankConnector, type Campaign } from '@catcher/core';
import { createKeyValueRepositories, createMemoryStorage } from '@catcher/storage/key-value';
import { beforeEach, expect, it, vi } from 'vitest';
import { chooseConnection, configurePlatform, removePlan, runScheduledPlan, savePlan, signOut, startApp, startRemindedRun, toggleReminders, useCatcher, type Scheduler } from '../src';

const campaigns: Campaign[] = [{ id: '1', name: '旅遊', registered: false }];
const user = { id: 'user', name: '', email: '', picture: '' };
const identity = { idNumber: 'A123456789', birthday: '1990-07-31' };

const submit = vi.fn<BankConnector['submit']>();
const show = vi.fn<(title: string, body: string) => void>();
const readIdentity = vi.fn<() => Promise<typeof identity | null>>();
const readCode = vi.fn<(image: string) => Promise<string>>();
const scheduler = {
  sync: vi.fn<Scheduler['sync']>(),
  sleep,
  askCode: vi.fn<Scheduler['askCode']>(),
};

const connector: BankConnector = {
  open: async () => ({ state: 's', challenge: { image: '', length: 4, expiresAt: '' } }),
  verify: async () => ({ state: 's', campaigns }),
  listCampaigns: async () => ({ state: 's', campaigns }),
  submit,
};

beforeEach(async () => {
  vi.resetAllMocks();
  submit.mockResolvedValue({ state: 's', outcome: 'registered' });
  scheduler.askCode.mockResolvedValue('1234');
  readCode.mockResolvedValue('');
  readIdentity.mockResolvedValue(identity);
  configurePlatform({
    gateway: createGateway(
      {
        repositories: createKeyValueRepositories(createMemoryStorage()),
        banks: [{ id: 'bank', code: '000', name: '測試銀行', registrationUrl: '' }],
        connectors: { bank: connector },
        seal: noSeal,
        createId: () => 'plan',
        now: () => new Date(),
      },
      user.id,
    ),
    auth: { restore: async () => ({ user, method: { type: 'device' } }), signIn: async () => user, signOut: async () => {} },
    vault: { read: readIdentity, save: async () => {}, clear: async () => {} },
    reminders: { read: async () => 'off', enable: async () => 'on', disable: async () => 'off', show },
    connections: { unavailable: {}, read: () => null, choose: () => {} },
    scheduler,
    readCode,
  });
  await startApp();
  await savePlan({
    bankId: 'bank',
    name: '旅遊',
    filter: { include: '', exclude: '' },
    opening: { type: 'monthly', days: [10], time: '15:00' },
    remindMinutes: 5,
  });
});

const lastSync = () => scheduler.sync.mock.lastCall?.[0];

it('tells the device when to wake up whenever the plans change', async () => {
  expect(lastSync()).toMatchObject([{ planId: 'plan', name: '旅遊' }]);
  await removePlan('plan');
  expect(lastSync()).toEqual([]);
  await signOut();
  expect(lastSync()).toEqual([]);
});

it('warns when a saved plan will not run because background runs are off', async () => {
  expect(useCatcher.getState().toast).toMatchObject({ tone: 'error', message: '活動已加入時刻表，但背景登錄還沒開啟，不會自動登錄' });
  await toggleReminders();
  const [plan] = useCatcher.getState().plans;
  await savePlan(plan);
  expect(useCatcher.getState().toast).toMatchObject({ tone: 'success', message: '活動已更新' });
});

it('registers in the background without notifying for a recognized code', async () => {
  readCode.mockResolvedValue('1234');
  await runScheduledPlan({ planId: 'plan', opensAt: new Date() });
  expect(scheduler.askCode).not.toHaveBeenCalled();
  expect(show.mock.calls).toEqual([['登錄完成', '旅遊', 'plan']]);
});

it('registers without any screen and schedules the next time', async () => {
  const before = scheduler.sync.mock.calls.length;
  await runScheduledPlan({ planId: 'plan', opensAt: new Date() });
  expect(useCatcher.getState().run).toBeNull();
  expect(scheduler.askCode.mock.calls[0][0]).toMatchObject({ plan: { id: 'plan' }, challenge: { length: 4 } });
  expect(submit).toHaveBeenCalledTimes(1);
  expect(show).toHaveBeenCalledWith('登錄完成', '旅遊', 'plan');
  expect(useCatcher.getState().records).toMatchObject([{ planId: 'plan', outcome: 'registered' }]);
  expect(scheduler.sync.mock.calls.length).toBe(before + 1);
});

it('asks the user for help instead of failing silently', async () => {
  scheduler.askCode.mockResolvedValueOnce(null);
  await runScheduledPlan({ planId: 'plan', opensAt: new Date() });
  readIdentity.mockResolvedValue(null);
  await runScheduledPlan({ planId: 'plan', opensAt: new Date() });
  expect(show.mock.calls.map(([, body]) => body)).toEqual(['請開啟 Catcher 完成登錄', '請先填寫登錄資料']);
  expect(submit).not.toHaveBeenCalled();
});

it('schedules again after reminders are turned on', async () => {
  const before = scheduler.sync.mock.calls.length;
  await toggleReminders();
  expect(scheduler.sync.mock.calls.length).toBe(before + 1);
  expect(lastSync()).toMatchObject([{ planId: 'plan' }]);
});

it('opens the run of a tapped reminder once the app has loaded', async () => {
  useCatcher.setState({ status: 'loading', plans: [] });
  startRemindedRun('plan');
  expect(useCatcher.getState().run).toBeNull();
  await startApp();
  await vi.waitFor(() => expect(useCatcher.getState().run).toMatchObject({ plan: { id: 'plan' }, phase: 'code' }));
});

it('remembers how this device reaches the banks', () => {
  expect(useCatcher.getState().connection).toBeNull();
  chooseConnection('device');
  expect(useCatcher.getState().connection).toBe('device');
});
