import type { Gateway, GatewayGroup } from '@catcher/core';
import { z } from 'zod';
import { isPushEndpoint } from './web-push';

const id = z.string().min(1).max(64);
const code = z.string().max(10);
const campaignId = z.string().max(100);
const session = z.string().max(32_768);
const pattern = z.string().max(4_000);
const time = z.string().max(5);

const plan = z.object({
  id: id.optional(),
  bankId: id,
  name: z.string().max(80),
  filter: z.object({ include: pattern, exclude: pattern }),
  opening: z.discriminatedUnion('type', [
    z.object({ type: z.literal('monthly'), days: z.array(z.number().int()).max(31), time, closesSameDay: z.boolean().optional() }),
    z.object({ type: z.literal('once'), date: z.string().max(10), time }),
    z.object({ type: z.literal('always') }),
  ]),
  remindMinutes: z.number().int().min(1).max(60),
});

const record = z.object({
  planId: id,
  bankId: id,
  campaignName: z.string().max(300),
  outcome: z.enum(['registered', 'full', 'unconfirmed']),
});

const identity = z.object({ idNumber: z.string().max(10), birthday: z.string().max(10) });
const endpoint = z.string().max(2_048).refine(isPushEndpoint);

type Procedures = {
  [Group in GatewayGroup]: {
    [Method in keyof Gateway[Group]]: z.ZodType<
      Gateway[Group][Method] extends (...args: infer Args) => unknown ? Args : never
    >;
  };
};

const procedures: Procedures = {
  clock: { read: z.tuple([]) },
  banks: { list: z.tuple([]) },
  plans: { list: z.tuple([]), listUpcoming: z.tuple([]), save: z.tuple([plan]), remove: z.tuple([id]) },
  records: { list: z.tuple([]), add: z.tuple([z.array(record).max(100)]) },
  devices: { save: z.tuple([endpoint]), remove: z.tuple([endpoint]) },
  registration: {
    open: z.tuple([id]),
    verify: z.tuple([id, session, identity, code]),
    listCampaigns: z.tuple([id, session]),
    challenge: z.tuple([id, session, campaignId]),
    submit: z.tuple([id, session, z.array(campaignId).min(1).max(100), code]),
  },
};

export function findProcedure(group: string, method: string): z.ZodType<unknown[]> | undefined {
  const methods = Object.hasOwn(procedures, group) ? procedures[group as GatewayGroup] : {};
  return Object.hasOwn(methods, method) ? (methods as Record<string, z.ZodType<unknown[]>>)[method] : undefined;
}
