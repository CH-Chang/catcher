import type { Plan, RegistrationRecord, Repositories } from '@catcher/core';

export interface KeyValueStorage {
  getItem(key: string): string | null | Promise<string | null>;
  setItem(key: string, value: string): unknown;
}

interface PlanRow {
  userId: string;
  plan: Plan;
  remindAt: string | null;
}

interface RecordRow {
  userId: string;
  record: RegistrationRecord;
}

interface DeviceRow {
  userId: string;
  endpoint: string;
}

function createTable<Row>(storage: KeyValueStorage, name: string) {
  const key = `catcher:${name}`;
  let queue: Promise<unknown> = Promise.resolve();
  const read = async (): Promise<Row[]> => JSON.parse((await storage.getItem(key)) ?? '[]');
  return {
    read,
    update(change: (rows: Row[]) => Row[]) {
      const task = queue.then(async () => {
        await storage.setItem(key, JSON.stringify(change(await read())));
      });
      queue = task.catch(() => {});
      return task;
    },
  };
}

export function createKeyValueRepositories(storage: KeyValueStorage): Repositories {
  const plans = createTable<PlanRow>(storage, 'plans');
  const records = createTable<RecordRow>(storage, 'records');
  const devices = createTable<DeviceRow>(storage, 'devices');
  const isOwn = (userId: string, planId: string) => (row: PlanRow) => row.userId === userId && row.plan.id === planId;

  return {
    plans: {
      list: async (userId) => (await plans.read()).filter((row) => row.userId === userId).map(({ plan }) => plan),
      save: (userId, plan, remindAt) =>
        plans.update((rows) => {
          const row = { userId, plan, remindAt: remindAt?.toISOString() ?? null };
          const index = rows.findIndex(isOwn(userId, plan.id));
          return index < 0 ? [...rows, row] : rows.with(index, row);
        }),
      remove: (userId, planId) => plans.update((rows) => rows.filter((row) => !isOwn(userId, planId)(row))),
      listDue: async (now) =>
        (await plans.read()).filter(({ remindAt }) => remindAt !== null && remindAt <= now.toISOString()),
    },
    records: {
      list: async (userId) =>
        (await records.read())
          .filter((row) => row.userId === userId)
          .map(({ record }) => record)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      add: (userId, added) => records.update((rows) => [...rows, ...added.map((record) => ({ userId, record }))]),
    },
    devices: {
      list: async (userId) =>
        (await devices.read()).filter((row) => row.userId === userId).map(({ endpoint }) => endpoint),
      save: (userId, endpoint) =>
        devices.update((rows) => [...rows.filter((row) => row.endpoint !== endpoint), { userId, endpoint }]),
      remove: (endpoint) => devices.update((rows) => rows.filter((row) => row.endpoint !== endpoint)),
    },
  };
}

export function createMemoryStorage(): KeyValueStorage {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}
