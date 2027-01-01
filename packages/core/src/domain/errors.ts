export type ErrorCode =
  | 'invalid'
  | 'signed-out'
  | 'not-found'
  | 'too-many-requests'
  | 'timeout'
  | 'unreachable'
  | 'bank-busy'
  | 'code-rejected'
  | 'session-expired'
  | 'page-changed'
  | 'unexpected';

const retryable: ReadonlySet<ErrorCode> = new Set(['timeout', 'unreachable', 'bank-busy']);

export class CatcherError extends Error {
  override readonly name = 'CatcherError';

  constructor(
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
  }

  get retryable() {
    return retryable.has(this.code);
  }
}

export const toCatcherError = (error: unknown) =>
  error instanceof CatcherError ? error : new CatcherError('unexpected', '系統發生錯誤，請稍後再試');
