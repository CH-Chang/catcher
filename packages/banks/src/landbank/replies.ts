import { CatcherError, type Campaign } from '@catcher/core';
import { taipeiTime } from '../http/taipei-time';

export interface CardEvent {
  eventId: string | number;
  name: string;
  eventType: string;
  startDate?: string;
  endDate?: string;
  registerLimit?: string | number;
  currentRegister?: string | number;
}

const day = 86_400_000;
const activity = 'A';

export function readJson<T>(text: string): T {
  try {
    return JSON.parse(text);
  } catch {
    throw new CatcherError('page-changed', '土地銀行的登錄頁面已經變更');
  }
}

export function readEvents(text: string) {
  const events = readJson<CardEvent[]>(text);
  if (!Array.isArray(events)) throw new CatcherError('page-changed', '土地銀行的登錄頁面已經變更');
  return events.filter(({ eventType }) => eventType === activity);
}

function startOfDay(text = '') {
  const [, year, month, date] = /(\d{4})\D(\d{1,2})\D(\d{1,2})/.exec(text) ?? [];
  return year ? taipeiTime(year, month, date).getTime() : null;
}

const isOver = ({ endDate }: CardEvent, now: number) => now >= (startOfDay(endDate) ?? Infinity) + day;

export const isFull = ({ registerLimit, currentRegister }: CardEvent) =>
  Boolean(registerLimit) && Number(registerLimit) === Number(currentRegister);

export function toCampaigns(events: CardEvent[], registry: CardEvent[], now = Date.now()): Campaign[] {
  const registeredIds = new Set(registry.map(({ eventId }) => eventId));
  const available = events
    .filter((event) => !registeredIds.has(event.eventId) && !isOver(event, now) && !isFull(event))
    .map((event) => {
      const opening = startOfDay(event.startDate) ?? 0;
      return {
        id: String(event.eventId),
        name: event.name,
        registered: false,
        ...(opening > now && { opensAt: new Date(opening).toISOString() }),
      };
    });
  const registered = registry
    .filter((event) => !isOver(event, now))
    .map(({ eventId, name }) => ({ id: String(eventId), name, registered: true }));
  return [...available, ...registered];
}
