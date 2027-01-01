import type { Campaign, Challenge } from '../domain/bank';
import { CatcherError, toCatcherError, type ErrorCode } from '../domain/errors';

export interface CodeHost {
  signal?: AbortSignal;
  readCode?(image: string): Promise<string>;
  askCode(challenge: Challenge, campaign?: Campaign): Promise<string | null>;
}

export const recognitionLimit = 3;
const attemptLimit = 3;

export function createCodeSolver({ signal, readCode, askCode }: CodeHost) {
  let misses = readCode ? 0 : recognitionLimit;
  let isRecognized = false;

  return {
    async solve(challenge: Challenge, campaign?: Campaign) {
      isRecognized = misses < recognitionLimit;
      if (!isRecognized) return askCode(challenge, campaign);
      const code = await readCode!(challenge.image).catch(() => '');
      signal?.throwIfAborted();
      if (code.length !== challenge.length) throw new CatcherError('code-rejected', '無法辨識驗證碼');
      return code;
    },
    accept() {
      if (isRecognized) misses = 0;
    },
    async repeatOn<T>(codes: ErrorCode[], task: () => Promise<T>) {
      for (let count = 1; ; ) {
        try {
          return await task();
        } catch (error) {
          const { code } = toCatcherError(error);
          if (!codes.includes(code)) throw error;
          if (code === 'code-rejected' && isRecognized && misses < recognitionLimit) misses += 1;
          else if (count === attemptLimit) throw error;
          else count += 1;
        }
      }
    },
  };
}

export type CodeSolver = ReturnType<typeof createCodeSolver>;
