import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { sendReminders, type Plan, type Repositories } from '@catcher/core';
import { describe, expect, it } from 'vitest';
import { createKeyValueRepositories, createMemoryStorage } from '../src/key-value';
import { createSqlRepositories, type SqlDriver, type SqlStatement } from '../src/sql';

function createSqliteDriver(): SqlDriver {
  const database = new DatabaseSync(':memory:');
  database.exec(readFileSync(new URL('../../../apps/api/migrations/0001_init.sql', import.meta.url), 'utf8'));
  return {
    all: async <Row>({ sql, params }: SqlStatement) => database.prepare(sql).all(...params) as Row[],
    batch: async (statements) => statements.forEach(({ sql, params }) => database.prepare(sql).run(...params)),
  };
}

const stores: Record<string, () => Repositories> = {
  'key-value': () => createKeyValueRepositories(createMemoryStorage()),
  sql: () => createSqlRepositories(createSqliteDriver()),
};

const plan: Plan = {
  id: 'plan-1',
  bankId: 'feib',
  name: '分期活動',
  filter: { include: '分期', exclude: '' },
  opening: { type: 'monthly', days: [10], time: '15:00' },
  remindMinutes: 5,
};

describe.each(Object.entries(stores))('%s repositories', (_name, createStore) => {
  it('keeps plans separate for each user', async () => {
    const { plans } = createStore();
    await plans.save('a', plan, null);
    await plans.save('a', { ...plan, name: '改名' }, null);
    await plans.remove('b', plan.id);
    expect(await plans.list('a')).toEqual([{ ...plan, name: '改名' }]);
    expect(await plans.list('b')).toEqual([]);
  });

  it('lists the newest records first', async () => {
    const { records } = createStore();
    const record = { planId: plan.id, bankId: 'feib', campaignName: '活動', outcome: 'registered' as const };
    const older = { ...record, id: '1', createdAt: '2027-01-01T00:00:00.000Z' };
    const newer = { ...record, id: '2', createdAt: '2027-02-01T00:00:00.000Z' };
    await records.add('a', [older, newer]);
    expect(await records.list('a')).toEqual([newer, older]);
  });

  it('sends each reminder once and drops devices that are gone', async () => {
    const store = createStore();
    const now = new Date('2027-01-10T06:55:00.000Z');
    await store.plans.save('a', plan, now);
    await store.devices.save('a', 'https://push/alive');
    await store.devices.save('a', 'https://push/gone');
    const pushed: string[] = [];
    const push = async (endpoint: string) => {
      pushed.push(endpoint);
      return endpoint.endsWith('gone') ? ('gone' as const) : ('sent' as const);
    };
    await sendReminders(store, push, now);
    await sendReminders(store, push, now);
    expect(pushed).toHaveLength(2);
    expect(await store.devices.list('a')).toEqual(['https://push/alive']);
  });
});
