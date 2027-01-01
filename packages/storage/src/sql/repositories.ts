import type { Plan, RegistrationRecord, Repositories } from '@catcher/core';
import { sql, type SqlDriver } from './driver';

interface PlanRow {
  user_id: string;
  body: string;
}

const toPlan = ({ body }: Pick<PlanRow, 'body'>): Plan => JSON.parse(body);

export function createSqlRepositories(driver: SqlDriver): Repositories {
  return {
    plans: {
      list: async (userId) =>
        (await driver.all<PlanRow>(sql`SELECT body FROM plans WHERE user_id = ${userId} ORDER BY rowid`)).map(toPlan),
      save: (userId, plan, remindAt) =>
        driver.batch([
          sql`INSERT INTO plans (user_id, id, body, remind_at)
              VALUES (${userId}, ${plan.id}, ${JSON.stringify(plan)}, ${remindAt?.toISOString() ?? null})
              ON CONFLICT (user_id, id) DO UPDATE SET body = excluded.body, remind_at = excluded.remind_at`,
        ]),
      remove: (userId, planId) => driver.batch([sql`DELETE FROM plans WHERE user_id = ${userId} AND id = ${planId}`]),
      listDue: async (now) =>
        (await driver.all<PlanRow>(sql`SELECT user_id, body FROM plans WHERE remind_at <= ${now.toISOString()}`)).map((row) => ({
          userId: row.user_id,
          plan: toPlan(row),
        })),
    },
    records: {
      list: (userId) =>
        driver.all<RegistrationRecord>(
          sql`SELECT id, plan_id AS planId, bank_id AS bankId, campaign_name AS campaignName, outcome, created_at AS createdAt
              FROM records WHERE user_id = ${userId} ORDER BY created_at DESC`,
        ),
      add: (userId, records) =>
        driver.batch(
          records.map(
            ({ id, planId, bankId, campaignName, outcome, createdAt }) =>
              sql`INSERT INTO records (id, user_id, plan_id, bank_id, campaign_name, outcome, created_at)
                  VALUES (${id}, ${userId}, ${planId}, ${bankId}, ${campaignName}, ${outcome}, ${createdAt})`,
          ),
        ),
    },
    devices: {
      list: async (userId) =>
        (await driver.all<{ endpoint: string }>(sql`SELECT endpoint FROM devices WHERE user_id = ${userId}`)).map(
          ({ endpoint }) => endpoint,
        ),
      save: (userId, endpoint) =>
        driver.batch([
          sql`INSERT INTO devices (endpoint, user_id) VALUES (${endpoint}, ${userId})
              ON CONFLICT (endpoint) DO UPDATE SET user_id = excluded.user_id`,
        ]),
      remove: (endpoint) => driver.batch([sql`DELETE FROM devices WHERE endpoint = ${endpoint}`]),
    },
  };
}
