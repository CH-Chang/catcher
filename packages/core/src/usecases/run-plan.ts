import type { Campaign, Submission } from '../domain/bank';
import { toCatcherError } from '../domain/errors';
import type { Identity } from '../domain/identity';
import { canRegister, selectCampaigns, withoutConflicts, type Plan } from '../domain/plan';
import { createCodeSolver, type CodeHost, type CodeSolver } from './solve-code';
import { attempt, holdSession, listOpenedCampaigns, type RunHost } from './wait-for-opening';

export interface UnattendedHost extends RunHost, CodeHost {
  identity: Identity;
  codePerCampaign: boolean;
  signal?: AbortSignal;
}

export interface PlanRun {
  status: 'done' | 'needs-user';
  submissions: Submission[];
}

const lateListingTime = 3 * 60_000;

const needsUser = (submissions: Submission[] = []): PlanRun => ({ status: 'needs-user', submissions });

export function runPlan(plan: Plan, opensAt: Date, host: UnattendedHost): Promise<PlanRun> {
  const solver = createCodeSolver(host);
  return solver.repeatOn(['code-rejected', 'session-expired'], () => runOnce(plan, opensAt, host, solver));
}

async function runOnce(plan: Plan, opensAt: Date, host: UnattendedHost, solver: CodeSolver): Promise<PlanRun> {
  const { registration, identity } = host;
  const { session, challenge } = await attempt(host, () => registration.open(plan.bankId));
  const code = challenge ? await solver.solve(challenge) : '';
  if (code === null) return needsUser();
  const verified = await attempt(host, () => registration.verify(plan.bankId, session, identity, code));
  if (challenge) solver.accept();
  const held = await holdSession(host, plan, verified, opensAt.getTime());
  const listing = await listOpenedCampaigns(host, plan, held.session, opensAt.getTime() + lateListingTime);
  const matched = selectCampaigns(listing.campaigns, plan.filter);
  const ready = matched.filter((campaign) => canRegister(campaign, host.now()));
  if (matched.length && matched.every(({ registered }) => registered)) return { status: 'done', submissions: [] };
  if (!ready.length || withoutConflicts(ready).length < ready.length) return needsUser();
  if (host.codePerCampaign) return submitOneByOne(plan, listing.session, ready, host, solver);
  const ids = ready.map(({ id }) => id);
  const { outcome } = await attempt(host, () => registration.submit(plan.bankId, listing.session, ids, ''));
  return { status: 'done', submissions: ready.map((campaign) => ({ ...campaign, outcome })) };
}

async function submitOneByOne(
  plan: Plan,
  session: string,
  campaigns: Campaign[],
  host: UnattendedHost,
  solver: CodeSolver,
): Promise<PlanRun> {
  const submissions: Submission[] = [];
  let isComplete = true;
  for (const campaign of campaigns) {
    try {
      const outcome = await solver.repeatOn(['code-rejected'], () => submitOne(plan, session, campaign, host, solver));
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

async function submitOne({ bankId }: Plan, session: string, campaign: Campaign, host: UnattendedHost, solver: CodeSolver) {
  const { registration } = host;
  const asked = await attempt(host, () => registration.challenge(bankId, session, campaign.id));
  if (!asked.challenge) return 'full';
  const code = await solver.solve(asked.challenge, campaign);
  if (code === null) return null;
  const { outcome } = await attempt(host, () => registration.submit(bankId, asked.session, [campaign.id], code));
  solver.accept();
  return outcome;
}
