import { CatcherError } from './errors';

export interface RetryOptions {
  attempts?: number;
  signal?: AbortSignal;
  onRetry?: (attempt: number, error: CatcherError) => void;
  wait?: (milliseconds: number, signal?: AbortSignal) => Promise<void>;
}

const firstDelay = 800;
const longestDelay = 8_000;

export const retryDelay = (attempt: number, random = Math.random()) =>
  Math.min(longestDelay, firstDelay * 1.8 ** (attempt - 1)) * (0.7 + random * 0.6);

export const sleep = (milliseconds: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    signal?.throwIfAborted();
    const abort = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      resolve();
    }, milliseconds);
    signal?.addEventListener('abort', abort, { once: true });
  });

export async function withRetry<T>(
  task: () => Promise<T>,
  { attempts = 6, signal, onRetry, wait = sleep }: RetryOptions = {},
): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    signal?.throwIfAborted();
    try {
      return await task();
    } catch (error) {
      if (!(error instanceof CatcherError) || !error.retryable || attempt >= attempts) throw error;
      onRetry?.(attempt + 1, error);
      await wait(retryDelay(attempt), signal);
    }
  }
}
