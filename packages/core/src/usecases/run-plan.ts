import type { Campaign, Challenge, Submission } from '../domain/bank';
import { toCatcherError, type ErrorCode } from '../domain/errors';
import type { Identity } from '../domain/identity';
import { canRegister, selectCampaigns, withoutConflicts, type Plan } from '../domain/plan';
import { attempt, holdSession, listOpenedCampaigns, type RunHost } from './wait-for-opening';

export interface UnattendedHost extends RunHost {
  identity: Identity;
  codePerCampaign: boolean;
  askCode(challenge: Challenge, campaign?: Campaign): Promise<string | null>;
}

export interface PlanRun {
  status: 'done' | 'needs-user';
  submissions: Submission[];
}

const codeAttempts = 3;

const needsUser = (submissions: Submission[] = []): PlanRun => ({ status: 'needs-user', submissions });

async function repeatOn<T>(codes: ErrorCode[], task: () => Promise<T>) {
  for (let count = 1; ; count += 1) {
    try {
      return await task();
    } catch (error) {
      if (count === codeAttempts || !codes.includes(toCatcherError(error).code)) throw error;
    }
  }
}

export const runPlan = (plan: Plan, opensAt: Date, host: UnattendedHost): Promise<PlanRun> =>
  repeatOn(['code-rejected', 'session-expired'], () => runOnce(plan, opensAt, host));

async function runOnce(plan: Plan, opensAt: Date, host: UnattendedHost): Promise<PlanRun> {
  const { registration, identity } = host;
  const { session, challenge } = await attempt(host, () => registration.open(plan.bankId));
  const code = challenge ? await host.askCode(challenge) : '';
  if (code === null) return needsUser();
  const verified = await attempt(host, () => registration.verify(plan.bankId, session, identity, code));
  const held = await holdSession(host, plan, verified, opensAt.getTime());
  const listing = await listOpenedCampaigns(host, plan, held.session);
  const matched = selectCampaigns(listing.campaigns, plan.filter);
  const ready = matched.filter((campaign) => canRegister(campaign, host.now()));
  if (matched.length && matched.every(({ registered }) => registered)) return { status: 'done', submissions: [] };
  if (!ready.length || withoutConflicts(ready).length < ready.length) return needsUser();
  if (host.codePerCampaign) return submitOneByOne(plan, listing.session, ready, host);
  const ids = ready.map(({ id }) => id);
  const { outcome } = await attempt(host, () => registration.submit(plan.bankId, listing.session, ids, ''));
  return { status: 'done', submissions: ready.map((campaign) => ({ ...campaign, outcome })) };
}

async function submitOneByOne(plan: Plan, session: string, campaigns: Campaign[], host: UnattendedHost): Promise<PlanRun> {
  const submissions: Submission[] = [];
  let isComplete = true;
  for (const campaign of campaigns) {
    try {
      const outcome = await repeatOn(['code-rejected'], () => submitOne(plan, session, campaign, host));
      if (!outcome) return needsUser(submissions);
      submissions.push({ ...campaign, outcome });
    } catch (error) {
      const { code } = toCatcherError(error);
      if (code === 'session-expired' && !submissions.length) throw error;
      if (code !== 'invalid') return needsUser(submissions);
      isComplete = false;
    }
  }
  return isComplete ? { status: 'done', submissions } : needsUser(submissions);
}

async function submitOne({ bankId }: Plan, session: string, campaign: Campaign, host: UnattendedHost) {
  const { registration } = host;
  const asked = await attempt(host, () => registration.challenge(bankId, session, campaign.id));
  if (!asked.challenge) return 'full';
  const code = await host.askCode(asked.challenge, campaign);
  if (code === null) return null;
  return (await attempt(host, () => registration.submit(bankId, asked.session, [campaign.id], code))).outcome;
}
