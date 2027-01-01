import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CatcherError, planWakeUps, runPlan, type Campaign, type Gateway, type Plan, type UnattendedHost } from '../src';

const plan: Plan = {
  id: 'plan',
  bankId: 'bank',
  name: '旅遊',
  filter: { include: '旅遊', exclude: '' },
  opening: { type: 'monthly', days: [10], time: '15:00' },
  remindMinutes: 5,
};
const opensAt = new Date('2027-01-10T15:00:00+08:00');
const campaigns: Campaign[] = [
  { id: '1', name: '旅遊 A', registered: false },
  { id: '2', name: '旅遊 B', registered: false },
  { id: '3', name: '保費', registered: false },
];
const challenge = { image: '', length: 4, expiresAt: '' };

const registration = {
  open: vi.fn<Gateway['registration']['open']>(),
  verify: vi.fn<Gateway['registration']['verify']>(),
  listCampaigns: vi.fn<Gateway['registration']['listCampaigns']>(),
  challenge: vi.fn<Gateway['registration']['challenge']>(),
  submit: vi.fn<Gateway['registration']['submit']>(),
};
const askCode = vi.fn<UnattendedHost['askCode']>();

let time: number;

const host = (codePerCampaign = false): UnattendedHost => ({
  registration,
  identity: { idNumber: 'A123456789', birthday: '1990-07-31' },
  codePerCampaign,
  now: () => time,
  sleep: async (milliseconds) => {
    time += milliseconds;
  },
  askCode,
});

beforeEach(() => {
  vi.resetAllMocks();
  time = opensAt.getTime() - 5 * 60_000;
  registration.open.mockResolvedValue({ session: 's', challenge });
  registration.verify.mockResolvedValue({ session: 's', campaigns });
  registration.listCampaigns.mockResolvedValue({ session: 's', campaigns });
  registration.challenge.mockResolvedValue({ session: 's', challenge });
  registration.submit.mockImplementation(async () => {
    expect(time).toBeGreaterThanOrEqual(opensAt.getTime());
    return { session: 's', outcome: 'registered' };
  });
  askCode.mockResolvedValue('1234');
});

describe('unattended run', () => {
  it('waits on the host timer and submits only after the opening', async () => {
    const { status, submissions } = await runPlan(plan, opensAt, host());
    expect(status).toBe('done');
    expect(submissions.map(({ id, outcome }) => [id, outcome])).toEqual([['1', 'registered'], ['2', 'registered']]);
    expect(registration.submit).toHaveBeenCalledExactlyOnceWith('bank', 's', ['1', '2'], '');
  });

  it('still registers when the system woke it up late', async () => {
    time = opensAt.getTime() + 20 * 60_000;
    expect((await runPlan(plan, opensAt, host())).status).toBe('done');
    expect(time).toBe(opensAt.getTime() + 20 * 60_000);
  });

  describe('when the bank lists the campaign late', () => {
    const minutes = (count: number) => opensAt.getTime() + count * 60_000;
    const listFrom = (start: number, before: Campaign[] = []) =>
      registration.listCampaigns.mockImplementation(async () => ({ session: 's', campaigns: time >= start ? campaigns : before }));

    it('keeps looking and registers soon after it appears', async () => {
      listFrom(minutes(2), [campaigns[2], { id: '0', name: '旅遊 上期', registered: true }]);
      expect((await runPlan(plan, opensAt, host())).status).toBe('done');
      expect(registration.submit).toHaveBeenCalledExactlyOnceWith('bank', 's', ['1', '2'], '');
      expect(time).toBeLessThanOrEqual(minutes(2) + 15_000);
    });

    it('hands over to the user after three minutes', async () => {
      listFrom(Infinity);
      expect((await runPlan(plan, opensAt, host())).status).toBe('needs-user');
      expect(time).toBe(minutes(3));
      expect(registration.listCampaigns.mock.calls.length).toBeLessThan(25);
    });

    it('keeps looking while the bank is busy and verifies again after the session expires', async () => {
      let hasExpired = false;
      registration.listCampaigns.mockImplementation(async () => {
        if (time < opensAt.getTime()) return { session: 's', campaigns: [] };
        if (time < minutes(1)) throw new CatcherError('bank-busy', '銀行忙碌中');
        if (!hasExpired) {
          hasExpired = true;
          throw new CatcherError('session-expired', '連線已過期');
        }
        return { session: 's', campaigns: time >= minutes(2) ? campaigns : [] };
      });
      expect((await runPlan(plan, opensAt, host())).status).toBe('done');
      expect(registration.verify).toHaveBeenCalledTimes(2);
    });

    it('checks only a few times when it was woken up long after the opening', async () => {
      time = minutes(20);
      listFrom(Infinity);
      expect((await runPlan(plan, opensAt, host())).status).toBe('needs-user');
      expect(registration.listCampaigns).toHaveBeenCalledTimes(6);
    });
  });

  it('asks nobody when the bank needs no code', async () => {
    registration.open.mockResolvedValue({ session: 's', challenge: null });
    expect((await runPlan(plan, opensAt, host())).status).toBe('done');
    expect(askCode).not.toHaveBeenCalled();
  });

  it('hands over to the user when nobody answers or a choice is needed', async () => {
    askCode.mockResolvedValueOnce(null);
    expect(await runPlan(plan, opensAt, host())).toEqual({ status: 'needs-user', submissions: [] });
    const conflicting = campaigns.map((campaign) => ({ ...campaign, exclusiveGroup: 'one' }));
    registration.listCampaigns.mockResolvedValue({ session: 's', campaigns: conflicting });
    expect((await runPlan(plan, opensAt, host())).status).toBe('needs-user');
    expect(registration.submit).not.toHaveBeenCalled();
  });

  it('asks again after a wrong code, but not forever', async () => {
    registration.verify.mockRejectedValue(new CatcherError('code-rejected', '驗證碼不正確'));
    await expect(runPlan(plan, opensAt, host())).rejects.toMatchObject({ code: 'code-rejected' });
    expect(askCode).toHaveBeenCalledTimes(3);
  });

  it('recognizes the code without asking anybody', async () => {
    const readCode = vi.fn(async () => '5678');
    expect((await runPlan(plan, opensAt, { ...host(), readCode })).status).toBe('done');
    expect(registration.verify.mock.calls[0][3]).toBe('5678');
    expect(askCode).not.toHaveBeenCalled();
  });

  it('asks the user only after recognition failed three times', async () => {
    const readCode = vi.fn<(image: string) => Promise<string>>();
    readCode.mockResolvedValueOnce('12').mockRejectedValueOnce(new Error('unavailable')).mockResolvedValue('0000');
    registration.verify.mockRejectedValueOnce(new CatcherError('code-rejected', '驗證碼不正確'));
    expect((await runPlan(plan, opensAt, { ...host(), readCode })).status).toBe('done');
    expect(readCode).toHaveBeenCalledTimes(3);
    expect(askCode).toHaveBeenCalledTimes(1);
    expect(registration.verify.mock.calls.map(([, , , code]) => code)).toEqual(['0000', '1234']);
  });

  it('counts failures across campaigns and starts over after a success', async () => {
    registration.open.mockResolvedValue({ session: 's', challenge: null });
    const readCode = vi.fn<(image: string) => Promise<string>>();
    for (const code of ['', '', '1111', '', '', '']) readCode.mockResolvedValueOnce(code);
    expect((await runPlan(plan, opensAt, { ...host(true), readCode })).status).toBe('done');
    expect(readCode).toHaveBeenCalledTimes(6);
    expect(askCode.mock.calls.map(([, campaign]) => campaign?.id)).toEqual(['2']);
  });

  it('stops when the bank keeps rejecting before showing another code', async () => {
    registration.open.mockResolvedValueOnce({ session: 's', challenge }).mockRejectedValue(new CatcherError('code-rejected', '驗證碼不正確'));
    registration.verify.mockRejectedValue(new CatcherError('code-rejected', '驗證碼不正確'));
    await expect(runPlan(plan, opensAt, { ...host(), readCode: async () => '0000' })).rejects.toMatchObject({ code: 'code-rejected' });
    expect(registration.open).toHaveBeenCalledTimes(6);
  });

  it('asks per campaign and keeps going when one is not allowed', async () => {
    registration.open.mockResolvedValue({ session: 's', challenge: null });
    registration.submit.mockRejectedValueOnce(new CatcherError('invalid', '不符合資格'));
    const { status, submissions } = await runPlan(plan, opensAt, host(true));
    expect(askCode.mock.calls.map(([, campaign]) => campaign?.id)).toEqual(['1', '2']);
    expect(status).toBe('needs-user');
    expect(submissions).toMatchObject([{ id: '2', outcome: 'registered' }]);
  });
});

it('plans when the device should wake up', () => {
  const now = new Date('2027-01-10T14:56:00+08:00');
  expect(planWakeUps([plan, { ...plan, id: 'always', opening: { type: 'always' } }], now)).toEqual([
    {
      planId: 'plan',
      name: '旅遊',
      wakeAt: new Date('2027-01-10T14:55:00+08:00'),
      opensAt: new Date('2027-01-10T15:00:00+08:00'),
    },
  ]);
});
