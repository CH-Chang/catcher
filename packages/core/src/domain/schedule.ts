import type { Opening, Plan, RegistrationRecord } from './plan';

const taipeiOffset = 8 * 3_600_000;
const minute = 60_000;

export function taipeiDate(date: Date) {
  const shifted = new Date(date.getTime() + taipeiOffset);
  return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth(), day: shifted.getUTCDate() };
}

function taipeiInstant(year: number, month: number, day: number, time: string) {
  const [hours, minutes] = time.split(':').map(Number);
  const midnight = new Date(Date.UTC(year, month, day));
  return midnight.getUTCDate() === day ? new Date(midnight.getTime() - taipeiOffset + (hours * 60 + minutes) * minute) : null;
}

export function openingAt(instant: string): Opening {
  const local = new Date(Date.parse(instant) + taipeiOffset).toISOString();
  return { type: 'once', date: local.slice(0, 10), time: local.slice(11, 16) };
}

function openingsAround(opening: Opening, date: Date): Date[] {
  if (opening.type === 'always') return [];
  if (opening.type === 'once') {
    const [year, month, day] = opening.date.split('-').map(Number);
    return [taipeiInstant(year, month - 1, day, opening.time)].filter((value) => value !== null);
  }
  const { year, month } = taipeiDate(date);
  return [-2, -1, 0, 1, 2]
    .flatMap((offset) => opening.days.map((day) => monthlyInstant(year, month + offset, day, opening.time)))
    .filter((value) => value !== null)
    .sort((a, b) => a.getTime() - b.getTime());
}

function monthlyInstant(year: number, month: number, day: number, time: string) {
  const first = new Date(Date.UTC(year, month, 1));
  return taipeiInstant(first.getUTCFullYear(), first.getUTCMonth(), day, time);
}

export const nextOpening = (opening: Opening, now: Date) =>
  openingsAround(opening, now).find((date) => date > now) ?? null;

export const previousOpening = (opening: Opening, now: Date) =>
  openingsAround(opening, now).findLast((date) => date <= now) ?? null;

export function nextReminder({ opening, remindMinutes }: Plan, now: Date) {
  const lead = remindMinutes * minute;
  const next = nextOpening(opening, new Date(now.getTime() + lead));
  return next && new Date(next.getTime() - lead);
}

export function isOpeningSoon({ opening, remindMinutes }: Plan, now: Date) {
  const next = nextOpening(opening, now);
  return next !== null && next.getTime() - now.getTime() <= remindMinutes * minute;
}

const sameMonth = (a: Date, b: Date) => {
  const [first, second] = [taipeiDate(a), taipeiDate(b)];
  return first.year === second.year && first.month === second.month;
};

const sameDay = (a: Date, b: Date) => sameMonth(a, b) && taipeiDate(a).day === taipeiDate(b).day;

function endOfDay(date: Date) {
  const { year, month, day } = taipeiDate(date);
  return new Date(Date.UTC(year, month, day + 1) - taipeiOffset);
}

function isWithinOpening(opening: Opening, now: Date) {
  const previous = previousOpening(opening, now);
  if (!previous) return false;
  if (opening.type !== 'monthly') return true;
  return opening.closesSameDay ? sameDay(previous, now) : sameMonth(previous, now);
}

export type PlanStatus = 'open' | 'waiting' | 'done';

export interface PlanProgress {
  status: PlanStatus;
  opensAt: Date | null;
  closesAt: Date | null;
  registeredAt: Date | null;
}

export function planProgress(plan: Plan, records: RegistrationRecord[], now: Date): PlanProgress {
  const { opening } = plan;
  const registered = records
    .filter((record) => record.planId === plan.id && record.outcome === 'registered')
    .map((record) => new Date(record.createdAt));
  const opensAt = nextOpening(opening, now);
  const isDone = opening.type === 'once' ? registered.length > 0 : registered.some((date) => sameMonth(date, now));
  if (isDone) return { status: 'done', opensAt, closesAt: null, registeredAt: registered[0] };
  if (opening.type === 'always') return { status: 'open', opensAt: null, closesAt: null, registeredAt: null };
  if (!isWithinOpening(opening, now)) return { status: 'waiting', opensAt, closesAt: null, registeredAt: null };
  const closesAt = opening.type === 'monthly' && opening.closesSameDay ? endOfDay(now) : null;
  return { status: 'open', opensAt, closesAt, registeredAt: null };
}
