import {
  CatcherError,
  createGateway,
  noSeal,
  selectCampaigns,
  type BankConnector,
  type Campaign,
  type Gateway,
  type Plan,
} from '@catcher/core';
import { createKeyValueRepositories, createMemoryStorage } from '@catcher/storage/key-value';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  browseCampaigns,
  cancelRun,
  closeEditor,
  configurePlatform,
  editPlan,
  pickCampaigns,
  refreshClock,
  refreshCode,
  registerCampaigns,
  startApp,
  startRun,
  submitCode,
  submitSelection,
  syncClock,
  useCatcher,
} from '../src';

const bank = { id: 'bank', code: '000', name: '測試銀行', registrationUrl: 'https://bank.test' };
const assistedBank = { ...bank, assisted: true, codePerCampaign: false };
const campaigns: Campaign[] = [
  { id: '1', name: '日本旅遊', registered: false },
  { id: '2', name: '保費分期', registered: false },
];
const plan: Plan = {
  id: 'plan',
  bankId: 'bank',
  name: '旅遊',
  filter: { include: '日本', exclude: '' },
  opening: { type: 'always' },
  remindMinutes: 5,
};

const connector = {
  open: vi.fn<BankConnector['open']>(),
  verify: vi.fn<BankConnector['verify']>(),
  listCampaigns: vi.fn<BankConnector['listCampaigns']>(),
  submit: vi.fn<BankConnector['submit']>(),
};

const readCode = vi.fn<(image: string) => Promise<string>>();
const prepareCodeReader = vi.fn<() => Promise<void>>();

let gateway: Gateway;

const run = () => useCatcher.getState().run;

beforeEach(async () => {
  vi.useFakeTimers({ now: new Date('2027-01-10T06:57:00Z') });
  vi.resetAllMocks();
  connector.open.mockResolvedValue({ state: 's', challenge: { image: '', length: 4, expiresAt: '' } });
  connector.verify.mockResolvedValue({ state: 's', campaigns });
  connector.listCampaigns.mockResolvedValue({ state: 's', campaigns });
  connector.submit.mockResolvedValue({ state: 's', outcome: 'registered' });
  const user = { id: 'user', name: '', email: '', picture: '' };
  gateway = createGateway(
    {
      repositories: createKeyValueRepositories(createMemoryStorage()),
      banks: [bank],
      connectors: { bank: connector },
      seal: noSeal,
      createId: () => crypto.randomUUID(),
      now: () => new Date(),
    },
    user.id,
  );
  readCode.mockRejectedValue(new Error('unavailable'));
  prepareCodeReader.mockRejectedValue(new Error('unavailable'));
  configurePlatform({
    gateway,
    connections: { unavailable: {}, read: () => null, choose: () => {} },
    prepareCodeReader,
    readCode,
    auth: {
      restore: async () => ({ user, method: { type: 'device' } }),
      signIn: async () => user,
      signOut: async () => {},
    },
    vault: {
      read: async () => ({ idNumber: 'A123456789', birthday: '1990-07-31' }),
      save: async () => {},
      clear: async () => {},
    },
    reminders: { read: async () => 'off', enable: async () => 'on', disable: async () => 'off', show: () => {} },
  });
  await startApp();
});

afterEach(() => {
  cancelRun();
  vi.useRealTimers();
});

describe('registration run', () => {
  it('submits only the matching campaigns', async () => {
    await startRun(plan);
    expect(run()?.phase).toBe('code');
    await submitCode('1234');
    expect(connector.submit).toHaveBeenCalledWith('s', ['1'], '');
    expect(run()).toMatchObject({ phase: 'done', outcome: 'registered' });
    expect(useCatcher.getState().records).toMatchObject([{ campaignName: '日本旅遊' }]);
  });

  it('asks for a new code when the bank rejects it', async () => {
    connector.verify.mockRejectedValueOnce(new CatcherError('code-rejected', '驗證碼不正確'));
    await startRun(plan);
    await submitCode('0000');
    expect(connector.open).toHaveBeenCalledTimes(2);
    expect(run()).toMatchObject({ phase: 'code', message: '驗證碼不正確', autoSubmits: false });
    await refreshCode();
    expect(run()).toMatchObject({ phase: 'code', message: '', autoSubmits: false });
    await startRun(plan);
    expect(run()?.autoSubmits).toBe(true);
  });

  it('holds the verified session until the opening time', async () => {
    await startRun({ ...plan, opening: { type: 'monthly', days: [10], time: '15:00' } });
    const submitted = submitCode('1234');
    await vi.advanceTimersByTimeAsync(179_000);
    expect(run()?.phase).toBe('waiting');
    expect(connector.submit).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2_000);
    await submitted;
    expect(run()?.phase).toBe('done');
  });

  it('asks before registering campaigns that exclude each other', async () => {
    const exclusive = campaigns.map((campaign) => ({ ...campaign, exclusiveGroup: 'x' }));
    connector.verify.mockResolvedValue({ state: 's', campaigns: exclusive });
    await startRun({ ...plan, filter: { include: '', exclude: '' } });
    await submitCode('1234');
    expect(run()?.phase).toBe('choosing');
    expect(connector.submit).not.toHaveBeenCalled();
  });

  it('browses a bank, fills the draft, and keeps the catalog', async () => {
    editPlan();
    await browseCampaigns(assistedBank);
    await submitCode('1234');
    expect(run()?.phase).toBe('browsing');
    expect(connector.submit).not.toHaveBeenCalled();
    pickCampaigns(bank.id, [campaigns[0]]);
    const { draft, catalogs } = useCatcher.getState();
    expect(run()).toBeNull();
    expect(draft?.name).toBe(campaigns[0].name);
    expect(selectCampaigns(catalogs[bank.id], draft!.filter)).toEqual([campaigns[0]]);
  });

  it('browses inline without a draft and opens one for the picked campaigns', async () => {
    closeEditor();
    await browseCampaigns(assistedBank);
    expect(run()?.isInline).toBe(true);
    await submitCode('1234');
    pickCampaigns(bank.id, [campaigns[0]]);
    expect(run()).toBeNull();
    expect(useCatcher.getState().draft).toMatchObject({ bankId: bank.id, name: campaigns[0].name });
  });

  it('registers the picked campaigns as soon as the code is accepted', async () => {
    closeEditor();
    await registerCampaigns(assistedBank, [campaigns[1]]);
    expect(run()?.phase).toBe('code');
    connector.verify.mockRejectedValueOnce(new CatcherError('code-rejected', ''));
    await submitCode('0000');
    expect(connector.submit).not.toHaveBeenCalled();
    await submitCode('1234');
    expect(connector.submit).toHaveBeenCalledExactlyOnceWith('s', ['2'], '');
    expect(run()?.phase).toBe('done');
  });

  it('waits for a confirmation when the bank asks for no code', async () => {
    connector.open.mockResolvedValue({ state: 's', challenge: null });
    await startRun(plan);
    expect(run()).toMatchObject({ phase: 'code', challenge: null });
    expect(connector.verify).not.toHaveBeenCalled();
    await submitCode('');
    expect(run()?.phase).toBe('done');
  });

  it('prepares the code reader while the bank is still connecting', async () => {
    connector.open.mockImplementation(async () => {
      expect(prepareCodeReader).toHaveBeenCalled();
      return { state: 's', challenge: null };
    });
    await startRun(plan);
    expect(run()?.phase).toBe('code');
  });

  it('suggests the code from the platform without submitting it', async () => {
    connector.open.mockResolvedValue({ state: 's', challenge: { image: 'image', length: 4, expiresAt: '' } });
    await startRun(plan);
    await vi.waitFor(() => expect(readCode).toHaveBeenCalledWith('image'));
    expect(run()).toMatchObject({ phase: 'code', suggestedCode: '' });
    readCode.mockResolvedValue('123');
    await startRun(plan);
    await vi.waitFor(() => expect(readCode).toHaveBeenCalledTimes(2));
    expect(run()?.suggestedCode).toBe('');
    readCode.mockResolvedValue('1234');
    await startRun(plan);
    await vi.waitFor(() => expect(run()?.suggestedCode).toBe('1234'));
    expect(connector.verify).not.toHaveBeenCalled();
  });

  it('repeats every campaign or the ones matching a pattern when none is picked', () => {
    closeEditor();
    pickCampaigns(bank.id, []);
    expect(useCatcher.getState().draft).toMatchObject({ name: '全部活動', filter: { include: '', exclude: '' } });
    closeEditor();
    pickCampaigns(bank.id, [], '魔BUY|旅遊');
    expect(useCatcher.getState().draft).toMatchObject({ name: '魔BUY|旅遊', filter: { include: '魔BUY|旅遊', exclude: '' } });
  });

  it('fills the opening of an upcoming campaign and never submits it early', async () => {
    const upcoming = { id: '9', name: '限量加碼', registered: false, opensAt: '2027-01-21T08:00:00.000Z' };
    connector.verify.mockResolvedValue({ state: 's', campaigns: [upcoming] });
    await startRun({ ...plan, opening: { type: 'always' }, filter: { include: '', exclude: '' } });
    await submitCode('1234');
    expect(run()?.phase).toBe('choosing');
    expect(connector.submit).not.toHaveBeenCalled();
    closeEditor();
    pickCampaigns(bank.id, [upcoming]);
    expect(useCatcher.getState().draft?.opening).toEqual({ type: 'once', date: '2027-01-21', time: '16:00' });
  });

  it('registers straight from the catalog with a single code', async () => {
    editPlan();
    await browseCampaigns(assistedBank);
    await submitCode('1234');
    await submitSelection([campaigns[0]]);
    expect(run()?.phase).toBe('done');
    expect(connector.open).toHaveBeenCalledTimes(1);
    expect(useCatcher.getState().draft).toBeNull();
    expect(useCatcher.getState().records).toHaveLength(1);
  });

  it('keeps the most accurate clock sample and ignores a failed refresh', async () => {
    const delays = [400, 40, 200, 300];
    const read = vi.spyOn(gateway.clock, 'read').mockImplementation(async () => {
      await vi.advanceTimersByTimeAsync(delays.shift()!);
      return Date.now() + 5_000;
    });
    await syncClock();
    expect(useCatcher.getState().clock).toEqual({ offset: 5_020, accuracy: 20 });
    read.mockRejectedValue(new CatcherError('unreachable', '連不上'));
    await refreshClock();
    expect(useCatcher.getState().clock.offset).toBe(5_020);
  });

  it('follows the server clock when the device is slow', async () => {
    vi.spyOn(gateway.clock, 'read').mockImplementation(async () => Date.now() + 60_000);
    await startRun({ ...plan, opening: { type: 'monthly', days: [10], time: '15:00' } });
    const submitted = submitCode('1234');
    await vi.advanceTimersByTimeAsync(119_000);
    expect(connector.submit).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2_000);
    await submitted;
    expect(run()?.phase).toBe('done');
  });

  it('keeps the session alive during a long wait and survives a slow bank', async () => {
    vi.setSystemTime(new Date('2027-01-10T06:46:00Z'));
    connector.listCampaigns.mockRejectedValueOnce(new CatcherError('timeout', '逾時'));
    await startRun({ ...plan, opening: { type: 'monthly', days: [10], time: '15:00' } });
    const submitted = submitCode('1234');
    await vi.advanceTimersByTimeAsync(13 * 60_000);
    expect(run()?.phase).toBe('waiting');
    expect(connector.listCampaigns.mock.calls.length).toBeGreaterThanOrEqual(8);
    await vi.advanceTimersByTimeAsync(61_000);
    await submitted;
    expect(run()?.phase).toBe('done');
  });

  it('asks for a new code when the session expires while waiting', async () => {
    connector.listCampaigns.mockRejectedValueOnce(new CatcherError('session-expired', '與銀行的連線已過期'));
    await startRun({ ...plan, opening: { type: 'monthly', days: [10], time: '15:00' } });
    const submitted = submitCode('1234');
    await vi.advanceTimersByTimeAsync(91_000);
    await submitted;
    expect(run()).toMatchObject({ phase: 'code', message: '與銀行的連線已過期' });
  });

  it('retries when the bank times out', async () => {
    connector.submit.mockRejectedValueOnce(new CatcherError('timeout', '逾時'));
    await startRun(plan);
    const submitted = submitCode('1234');
    await vi.advanceTimersByTimeAsync(2_000);
    await submitted;
    expect(connector.submit).toHaveBeenCalledTimes(2);
    expect(run()?.phase).toBe('done');
  });

  it('lets the user choose when nothing matches', async () => {
    await startRun({ ...plan, filter: { include: '機場接送', exclude: '' } });
    await submitCode('1234');
    expect(run()?.phase).toBe('choosing');
    await submitSelection([campaigns[1]]);
    expect(run()).toMatchObject({ phase: 'done', submitted: [campaigns[1]] });
  });

  it('stops everything once cancelled', async () => {
    await startRun({ ...plan, opening: { type: 'monthly', days: [10], time: '15:00' } });
    const submitted = submitCode('1234');
    await vi.advanceTimersByTimeAsync(1_000);
    cancelRun();
    await vi.advanceTimersByTimeAsync(300_000);
    await submitted;
    expect(run()).toBeNull();
    expect(connector.submit).not.toHaveBeenCalled();
  });

  describe('with a code for every campaign', () => {
    const challenge = vi.fn<NonNullable<BankConnector['challenge']>>();
    const perCampaignBank = { ...assistedBank, codePerCampaign: true };

    beforeEach(() => {
      challenge.mockReset().mockResolvedValue({ state: 's', challenge: { image: '', length: 4, expiresAt: '' } });
      connector.open.mockResolvedValue({ state: 's', challenge: null });
      Object.assign(connector, { challenge });
      useCatcher.setState({ banks: [perCampaignBank] });
    });

    afterEach(() => {
      Reflect.deleteProperty(connector, 'challenge');
    });

    it('lists without a code, then asks for one before each registration', async () => {
      await browseCampaigns(perCampaignBank);
      expect(run()?.phase).toBe('browsing');
      await registerCampaigns(perCampaignBank, campaigns);
      expect(run()).toMatchObject({ phase: 'code', awaiting: campaigns });
      await submitCode('1111');
      expect(run()).toMatchObject({ phase: 'code', awaiting: [campaigns[1]] });
      await submitCode('2222');
      expect(connector.submit.mock.calls).toEqual([
        ['s', ['1'], '1111'],
        ['s', ['2'], '2222'],
      ]);
      expect(run()).toMatchObject({ phase: 'done', outcome: 'registered' });
      expect(useCatcher.getState().records).toHaveLength(2);
    });

    it('asks again for the same campaign when the code is wrong', async () => {
      connector.submit.mockRejectedValueOnce(new CatcherError('code-rejected', '驗證碼不正確'));
      await browseCampaigns(perCampaignBank);
      await registerCampaigns(perCampaignBank, [campaigns[0]]);
      await submitCode('0000');
      expect(run()).toMatchObject({ phase: 'code', message: '驗證碼不正確', awaiting: [campaigns[0]] });
      expect(challenge).toHaveBeenLastCalledWith('s', '1');
    });

    it('moves on when a campaign is full or not for this cardholder', async () => {
      challenge.mockResolvedValueOnce({ state: 's', challenge: null });
      await browseCampaigns(perCampaignBank);
      await registerCampaigns(perCampaignBank, campaigns);
      expect(run()).toMatchObject({ phase: 'code', awaiting: [campaigns[1]], submitted: [{ id: '1', outcome: 'full' }] });
      await submitCode('1234');
      expect(run()).toMatchObject({ phase: 'done', outcome: null });
      connector.submit.mockRejectedValueOnce(new CatcherError('invalid', '不符合資格'));
      await browseCampaigns(perCampaignBank);
      await registerCampaigns(perCampaignBank, campaigns);
      await submitCode('1234');
      expect(useCatcher.getState().toast?.message).toBe('日本旅遊：不符合資格');
      await submitCode('1234');
      expect(run()?.submitted).toMatchObject([{ id: '2', outcome: 'registered' }]);
    });

    it('starts over and keeps the rest of the picks when the session expires', async () => {
      await browseCampaigns(perCampaignBank);
      await registerCampaigns(perCampaignBank, campaigns);
      connector.submit.mockRejectedValueOnce(new CatcherError('session-expired', '與銀行的連線已過期'));
      await submitCode('1234');
      expect(connector.open).toHaveBeenCalledTimes(2);
      expect(run()).toMatchObject({ phase: 'code', awaiting: campaigns });
    });
  });
});
