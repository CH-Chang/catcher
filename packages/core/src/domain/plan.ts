import type { Campaign, Outcome } from './bank';
import { CatcherError } from './errors';

export type Opening =
  | { type: 'monthly'; days: number[]; time: string; closesSameDay?: boolean }
  | { type: 'once'; date: string; time: string }
  | { type: 'always' };

export interface CampaignFilter {
  include: string;
  exclude: string;
}

export interface Plan {
  id: string;
  bankId: string;
  name: string;
  filter: CampaignFilter;
  opening: Opening;
  remindMinutes: number;
}

export type PlanInput = Omit<Plan, 'id'> & { id?: string };

export type PlanPreset = Pick<Plan, 'name' | 'filter' | 'opening'>;

export interface RegistrationRecord {
  id: string;
  planId: string;
  bankId: string;
  campaignName: string;
  outcome: Outcome;
  createdAt: string;
}

export type RecordInput = Omit<RegistrationRecord, 'id' | 'createdAt'>;

export function isPattern(value: string) {
  try {
    new RegExp(value, 'iu');
    return true;
  } catch {
    return false;
  }
}

export function selectCampaigns(campaigns: Campaign[], { include, exclude }: CampaignFilter) {
  const included = new RegExp(include, 'iu');
  const excluded = exclude ? new RegExp(exclude, 'iu') : null;
  return campaigns.filter(({ name }) => included.test(name) && !excluded?.test(name));
}

export const canRegister = ({ registered, opensAt, upcoming }: Campaign, now: number) =>
  !registered && !upcoming && (!opensAt || Date.parse(opensAt) <= now);

export const withoutConflicts = (campaigns: Campaign[]) =>
  campaigns.filter(
    ({ exclusiveGroup }, index) =>
      !exclusiveGroup || !campaigns.some((other, position) => position !== index && other.exclusiveGroup === exclusiveGroup),
  );

const toPattern = (name: string) => name.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&').replace(/\d+(?=[年月])/g, '\\d+');

export const filterFor = (campaigns: Campaign[]): CampaignFilter => ({
  include: campaigns.map(({ name }) => toPattern(name)).join('|'),
  exclude: '',
});

const isTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

function isOpening(opening: Opening) {
  if (opening.type === 'always') return true;
  if (!isTime(opening.time)) return false;
  return opening.type === 'once'
    ? /^\d{4}-\d{2}-\d{2}$/.test(opening.date) && !Number.isNaN(Date.parse(opening.date))
    : opening.days.length > 0 && opening.days.every((day) => Number.isInteger(day) && day >= 1 && day <= 31);
}

export function validatePlan(input: PlanInput): PlanInput {
  const name = input.name.trim();
  if (!name) throw new CatcherError('invalid', '請輸入活動名稱');
  if (!isPattern(input.filter.include) || !isPattern(input.filter.exclude)) {
    throw new CatcherError('invalid', '篩選規則的格式不正確');
  }
  if (!isOpening(input.opening)) throw new CatcherError('invalid', '請設定開放登錄的時間');
  return { ...input, name };
}
