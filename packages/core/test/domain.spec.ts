import { describe, expect, it, vi } from 'vitest';
import {
  CatcherError,
  filterFor,
  isIdNumber,
  isOpeningSoon,
  nextOpening,
  nextReminder,
  planProgress,
  selectCampaigns,
  withRetry,
  type Opening,
  type Plan,
  type RegistrationRecord,
} from '../src';

const at = (value: string) => new Date(`${value}+08:00`);
const monthly = (days: number[], time = '15:00'): Opening => ({ type: 'monthly', days, time });
const planWith = (opening: Opening): Plan => ({
  id: 'plan',
  bankId: 'feib',
  name: '測試',
  filter: { include: '', exclude: '' },
  opening,
  remindMinutes: 5,
});

describe('schedule', () => {
  it('finds the next opening in Taipei time', () => {
    expect(nextOpening(monthly([1, 11, 21]), at('2027-01-11T15:00'))).toEqual(at('2027-01-21T15:00'));
    expect(nextOpening(monthly([1]), at('2027-12-31T23:00'))).toEqual(at('2028-01-01T15:00'));
  });

  it('skips months without the chosen day', () => {
    expect(nextOpening(monthly([31]), at('2027-01-31T16:00'))).toEqual(at('2027-03-31T15:00'));
  });

  it('moves on to the following opening once a reminder is due', () => {
    const plan = planWith(monthly([10]));
    expect(nextReminder(plan, at('2027-01-10T14:54'))).toEqual(at('2027-01-10T14:55'));
    expect(nextReminder(plan, at('2027-01-10T14:55'))).toEqual(at('2027-02-10T14:55'));
  });

  it('closes at the end of the day when only open that day', () => {
    const sameDay = planWith({ type: 'monthly', days: [1], time: '08:00', closesSameDay: true });
    const statusAt = (time: string) => planProgress(sameDay, [], at(time)).status;
    expect(statusAt('2027-01-01T07:59')).toBe('waiting');
    expect(statusAt('2027-01-01T23:59')).toBe('open');
    expect(statusAt('2027-01-02T00:00')).toBe('waiting');
    expect(planProgress(sameDay, [], at('2027-01-01T12:00')).closesAt).toEqual(at('2027-01-02T00:00'));
  });

  it('knows when a plan is inside its reminder window', () => {
    const plan = planWith(monthly([10]));
    expect(isOpeningSoon(plan, at('2027-01-10T14:54'))).toBe(false);
    expect(isOpeningSoon(plan, at('2027-01-10T14:56'))).toBe(true);
    expect(isOpeningSoon(planWith({ type: 'always' }), at('2027-01-10T14:56'))).toBe(false);
  });

  it('tracks the progress of a monthly plan', () => {
    const plan = planWith(monthly([10]));
    const record: RegistrationRecord = {
      id: 'record',
      planId: 'plan',
      bankId: 'feib',
      campaignName: '測試',
      outcome: 'registered',
      createdAt: at('2027-01-10T15:01').toISOString(),
    };
    expect(planProgress(plan, [], at('2027-01-09T12:00')).status).toBe('waiting');
    expect(planProgress(plan, [], at('2027-01-12T12:00')).status).toBe('open');
    expect(planProgress(plan, [record], at('2027-01-12T12:00')).status).toBe('done');
    expect(planProgress(plan, [record], at('2027-02-01T12:00')).status).toBe('waiting');
  });
});

describe('selectCampaigns', () => {
  const campaigns = ['日本旅遊加碼', '日本藥妝', '保費分期'].map((name) => ({ id: name, name, registered: false }));

  it('selects everything without a filter', () => {
    expect(selectCampaigns(campaigns, { include: '', exclude: '' })).toHaveLength(3);
  });

  it('applies the include and exclude patterns', () => {
    expect(selectCampaigns(campaigns, { include: '日本|保費', exclude: '藥妝' }).map(({ name }) => name)).toEqual([
      '日本旅遊加碼',
      '保費分期',
    ]);
  });
});

describe('filterFor', () => {
  const campaign = (name: string) => ({ id: name, name, registered: false });

  it('matches the same campaigns next month and treats symbols literally', () => {
    const filter = filterFor([campaign('1月旅遊加碼(限量)'), campaign('超市 3%+')]);
    const later = ['12月旅遊加碼(限量)', '超市 3%+', '1月旅遊加碼限量', '超市 3%'].map(campaign);
    expect(selectCampaigns(later, filter).map(({ name }) => name)).toEqual(['12月旅遊加碼(限量)', '超市 3%+']);
  });
});

describe('isIdNumber', () => {
  it('verifies the checksum', () => {
    expect(isIdNumber('A123456789')).toBe(true);
    expect(isIdNumber('A123456788')).toBe(false);
  });
});

describe('withRetry', () => {
  const wait = async () => {};

  it('retries while the bank is unavailable', async () => {
    const task = vi.fn().mockRejectedValueOnce(new CatcherError('timeout', '逾時')).mockResolvedValue('ok');
    await expect(withRetry(task, { wait })).resolves.toBe('ok');
    expect(task).toHaveBeenCalledTimes(2);
  });

  it('stops at once when the code is rejected', async () => {
    const task = vi.fn().mockRejectedValue(new CatcherError('code-rejected', '驗證碼錯誤'));
    await expect(withRetry(task, { wait })).rejects.toThrow('驗證碼錯誤');
    expect(task).toHaveBeenCalledTimes(1);
  });

  it('gives up after the last attempt', async () => {
    const task = vi.fn().mockRejectedValue(new CatcherError('timeout', '逾時'));
    await expect(withRetry(task, { wait, attempts: 3 })).rejects.toThrow('逾時');
    expect(task).toHaveBeenCalledTimes(3);
  });
});
