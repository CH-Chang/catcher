import type { Campaign } from '../domain/bank';
import { toCatcherError } from '../domain/errors';
import { canRegister, selectCampaigns, type Plan } from '../domain/plan';
import { retryDelay, withRetry, type RetryOptions } from '../domain/retry';
import type { Gateway } from '../gateway';

export interface RunHost {
  registration: Gateway['registration'];
  now(): number;
  sleep: NonNullable<RetryOptions['wait']>;
  signal?: AbortSignal;
  onRetry?: RetryOptions['onRetry'];
}

export interface Listing {
  session: string;
  campaigns: Campaign[];
}

const listingAttempts = 6;
const listingInterval = 15_000;
const keepAliveInterval = 90_000;
const quietTime = 20_000;

export async function attempt<T>({ signal, sleep, onRetry }: RunHost, task: () => Promise<T>) {
  const result = await withRetry(task, { signal, onRetry, wait: sleep });
  signal?.throwIfAborted();
  return result;
}

export async function holdSession(host: RunHost, { bankId }: Plan, listing: Listing, until: number): Promise<Listing> {
  let current = listing;
  while (host.now() < until) {
    await host.sleep(Math.min(keepAliveInterval, until - host.now()), host.signal);
    if (until - host.now() <= quietTime) continue;
    try {
      current = await host.registration.listCampaigns(bankId, current.session);
    } catch (error) {
      if (!toCatcherError(error).retryable) throw error;
    }
    host.signal?.throwIfAborted();
  }
  return current;
}

export async function listOpenedCampaigns(
  host: RunHost,
  { bankId, filter }: Plan,
  session: string,
  until = 0,
): Promise<Listing> {
  let current = session;
  for (let count = 1; ; count += 1) {
    const isLast = () => count >= listingAttempts && host.now() >= until;
    try {
      const listing = await attempt(host, () => host.registration.listCampaigns(bankId, current));
      const isReady = selectCampaigns(listing.campaigns, filter).some((campaign) => canRegister(campaign, host.now()));
      if (isReady || isLast()) return listing;
      current = listing.session;
    } catch (error) {
      if (host.signal?.aborted || !toCatcherError(error).retryable || host.now() >= until) throw error;
    }
    const delay = count < listingAttempts ? retryDelay(count) : Math.min(listingInterval, until - host.now());
    await host.sleep(delay, host.signal);
  }
}
