import {
  canRegister,
  nextOpening,
  retryDelay,
  selectCampaigns,
  sleep,
  toCatcherError,
  withoutConflicts,
  withRetry,
  type Campaign,
  type Challenge,
  type Outcome,
  type Plan,
} from '@catcher/core';
import { refreshClock } from './actions/refresh-clock';
import { currentTime } from './clock';
import { showToast } from './feedback';
import { platform } from './platform';
import { useCatcher, type Run, type RunPhase, type RunPurpose, type Submission } from './store';

const longestWait = 15 * 60_000;
const listingAttempts = 6;
const keepAliveInterval = 90_000;
const quietTime = 20_000;

let controller = new AbortController();

export const currentRun = () => {
  const { run } = useCatcher.getState();
  if (!run) throw new Error('No registration is running');
  return run;
};

export const patchRun = (patch: Partial<Run>) =>
  useCatcher.setState(({ run }) => (run ? { run: { ...run, ...patch } } : {}));

export function openRun(plan: Plan, purpose: RunPurpose) {
  controller.abort();
  controller = new AbortController();
  useCatcher.setState({
    run: {
      plan,
      purpose,
      isInline: purpose === 'browse' && !useCatcher.getState().draft,
      phase: 'connecting',
      attempt: 1,
      message: '',
      session: '',
      challenge: null,
      suggestedCode: '',
      opensAt: null,
      campaigns: [],
      queued: new Set(),
      awaiting: [],
      submitted: [],
      outcome: null,
    },
  });
}

export function closeRun() {
  controller.abort();
  useCatcher.setState({ run: null });
}

export async function guardRun(task: (signal: AbortSignal) => Promise<void>) {
  const { signal } = controller;
  try {
    await task(signal);
  } catch (error) {
    if (signal.aborted) return;
    const { code, message } = toCatcherError(error);
    if (code === 'code-rejected' || code === 'session-expired') {
      const { awaiting } = currentRun();
      if (code === 'session-expired' && awaiting.length) patchRun({ awaiting: [], queued: new Set(awaiting.map(({ id }) => id)) });
      return guardRun((next) => requestCode(next, message));
    }
    patchRun({ phase: 'failed', message });
  }
}

async function step<T>(phase: RunPhase, signal: AbortSignal, task: () => Promise<T>) {
  patchRun({ phase, attempt: 1 });
  const result = await withRetry(task, { signal, onRetry: (attempt) => !signal.aborted && patchRun({ attempt }) });
  signal.throwIfAborted();
  return result;
}

export async function requestCode(signal: AbortSignal, message = ''): Promise<void> {
  patchRun({ message, challenge: null, suggestedCode: '' });
  const { plan, session: current, awaiting } = currentRun();
  const { registration } = platform().gateway;
  const [campaign] = awaiting;
  const { session, challenge } = await step('connecting', signal, () =>
    campaign ? registration.challenge(plan.bankId, current, campaign.id) : registration.open(plan.bankId),
  );
  patchRun({ session });
  if (campaign && !challenge) return settleCampaign(signal, 'full');
  if (!challenge && needsCodePerCampaign()) return verifyCode(signal, '');
  patchRun({ phase: 'code', challenge });
  if (challenge) void suggestCode(challenge);
}

const needsCodePerCampaign = () => {
  const { bankId } = currentRun().plan;
  return useCatcher.getState().banks.some(({ id, codePerCampaign }) => id === bankId && codePerCampaign);
};

async function suggestCode({ image, length }: Challenge) {
  const suggestedCode = await platform()
    .readCode?.(image)
    .catch(() => '');
  if (suggestedCode?.length === length && useCatcher.getState().run?.challenge?.image === image) patchRun({ suggestedCode });
}

export const enterCode = (signal: AbortSignal, code: string) =>
  currentRun().awaiting.length ? submitAwaiting(signal, code) : verifyCode(signal, code);

async function verifyCode(signal: AbortSignal, code: string) {
  const { identity } = useCatcher.getState();
  const { plan, purpose, session } = currentRun();
  if (!identity) return patchRun({ phase: 'identity' });
  patchRun({ message: '' });
  const verified = await step('verifying', signal, () =>
    platform().gateway.registration.verify(plan.bankId, session, identity, code),
  );
  patchRun(verified);
  useCatcher.setState(({ catalogs }) => ({ catalogs: { ...catalogs, [plan.bankId]: verified.campaigns } }));
  if (purpose === 'browse') return submitQueued(signal);
  await refreshClock();
  signal.throwIfAborted();
  const now = currentTime();
  const opensAt = nextOpening(plan.opening, new Date(now));
  if (!opensAt || opensAt.getTime() - now > longestWait) return chooseCampaigns(signal, verified.campaigns);
  patchRun({ phase: 'waiting', opensAt });
  await holdSession(signal, opensAt.getTime());
  await chooseCampaigns(signal, await listOpenedCampaigns(signal));
}

export async function submitQueued(signal: AbortSignal) {
  const { campaigns, queued } = currentRun();
  const ready = campaigns.filter((campaign) => queued.has(campaign.id) && canRegister(campaign, currentTime()));
  if (ready.length) return submitCampaigns(signal, ready);
  patchRun({ phase: 'browsing' });
}

async function holdSession(signal: AbortSignal, until: number) {
  while (currentTime() < until) {
    await sleep(Math.min(keepAliveInterval, until - currentTime()), signal);
    if (until - currentTime() > quietTime) await keepSessionAlive(signal);
  }
}

async function keepSessionAlive(signal: AbortSignal) {
  const { plan, session } = currentRun();
  try {
    const listed = await platform().gateway.registration.listCampaigns(plan.bankId, session);
    signal.throwIfAborted();
    patchRun(listed);
  } catch (error) {
    if (signal.aborted || !toCatcherError(error).retryable) throw error;
  }
}

async function listOpenedCampaigns(signal: AbortSignal) {
  const { plan } = currentRun();
  for (let attempt = 1; ; attempt += 1) {
    const listed = await step('listing', signal, () =>
      platform().gateway.registration.listCampaigns(plan.bankId, currentRun().session),
    );
    patchRun(listed);
    const isReady = selectCampaigns(listed.campaigns, plan.filter).some((campaign) => canRegister(campaign, currentTime()));
    if (isReady || attempt === listingAttempts) return listed.campaigns;
    await sleep(retryDelay(attempt), signal);
  }
}

async function chooseCampaigns(signal: AbortSignal, campaigns: Campaign[]) {
  const matched = selectCampaigns(campaigns, currentRun().plan.filter);
  const remaining = matched.filter((campaign) => canRegister(campaign, currentTime()));
  if (remaining.length && withoutConflicts(remaining).length === remaining.length) return submitCampaigns(signal, remaining);
  if (matched.length && matched.every(({ registered }) => registered)) {
    return completeRun(matched.map((campaign) => ({ ...campaign, outcome: 'registered' })));
  }
  patchRun({ phase: 'choosing' });
}

export async function submitCampaigns(signal: AbortSignal, campaigns: Campaign[]) {
  if (needsCodePerCampaign()) {
    patchRun({ awaiting: campaigns });
    return requestCode(signal);
  }
  const { plan, session } = currentRun();
  const { outcome } = await step('submitting', signal, () =>
    platform().gateway.registration.submit(
      plan.bankId,
      session,
      campaigns.map(({ id }) => id),
      '',
    ),
  );
  await completeRun(campaigns.map((campaign) => ({ ...campaign, outcome })));
}

async function submitAwaiting(signal: AbortSignal, code: string) {
  const { plan, session, awaiting, submitted } = currentRun();
  const [campaign] = awaiting;
  patchRun({ message: '' });
  const result = await step('submitting', signal, () =>
    platform().gateway.registration.submit(plan.bankId, session, [campaign.id], code),
  ).catch((error: unknown) => {
    const { code: reason, message } = toCatcherError(error);
    const isOnly = awaiting.length === 1 && !submitted.length;
    if (signal.aborted || reason !== 'invalid' || isOnly) throw error;
    showToast('error', `${campaign.name}：${message}`);
  });
  await settleCampaign(signal, result?.outcome);
}

async function settleCampaign(signal: AbortSignal, outcome?: Outcome) {
  const { awaiting, submitted } = currentRun();
  const [campaign, ...rest] = awaiting;
  const added = outcome ? [{ ...campaign, outcome }] : [];
  patchRun({ awaiting: rest, submitted: [...submitted, ...added] });
  await saveRecords(added);
  signal.throwIfAborted();
  if (rest.length) return requestCode(signal);
  finishRun(currentRun().submitted);
}

async function completeRun(submitted: Submission[]) {
  finishRun(submitted);
  await saveRecords(submitted);
}

const outcomeTitles = { registered: '登錄完成', full: '活動已額滿', unconfirmed: '請確認登錄結果' };

function finishRun(submitted: Submission[]) {
  const { plan, purpose } = currentRun();
  const [first] = submitted;
  const outcome = submitted.every((campaign) => campaign.outcome === first.outcome) ? first.outcome : null;
  patchRun({ phase: 'done', submitted, outcome });
  if (purpose === 'browse') useCatcher.setState({ draft: null });
  platform().reminders.show(outcome ? outcomeTitles[outcome] : '部分活動沒有登錄成功', plan.name);
}

async function saveRecords(submitted: Submission[]) {
  if (!submitted.length) return;
  const { plan } = currentRun();
  try {
    const added = await platform().gateway.records.add(
      submitted.map(({ name, outcome }) => ({ planId: plan.id, bankId: plan.bankId, campaignName: name, outcome })),
    );
    useCatcher.setState(({ records }) => ({ records: [...added, ...records] }));
  } catch {
    showToast('error', '登錄已送出，但紀錄沒有存下來');
  }
}
