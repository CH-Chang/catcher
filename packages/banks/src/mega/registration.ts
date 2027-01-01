import { CatcherError, type Outcome } from '@catcher/core';

export interface Reply {
  err?: unknown;
  msg?: string;
}

const busy = '兆豐銀行系統忙碌中';
const wrongIdentity = '身分證字號或生日不正確';
const expiredTicket = '這張驗證碼已失效';

const outcomes: Record<string, Outcome> = {
  'duplicate error': 'registered',
  '7005': 'registered',
  soldout: 'full',
  '7006': 'full',
  'without valid ticket': 'full',
};

const errors: Record<string, CatcherError> = {
  'captcha error': new CatcherError('code-rejected', '驗證碼不正確'),
  'ticket invalid': new CatcherError('code-rejected', expiredTicket),
  'ticket already sold': new CatcherError('code-rejected', expiredTicket),
  '1002': new CatcherError('bank-busy', busy),
  '9998': new CatcherError('bank-busy', busy),
  '9999': new CatcherError('bank-busy', busy),
  'login error': new CatcherError('invalid', wrongIdentity),
  'data verify fail': new CatcherError('invalid', wrongIdentity),
  '7001': new CatcherError('invalid', wrongIdentity),
  '7007': new CatcherError('invalid', wrongIdentity),
  'not open': new CatcherError('invalid', '活動還沒開放登錄'),
  'already close': new CatcherError('invalid', '活動已經截止登錄'),
  '7002': new CatcherError('invalid', '不符合這個活動的登錄資格'),
  '7008': new CatcherError('invalid', '這個活動限信用卡持卡人參加'),
  '7009': new CatcherError('invalid', '這個活動限 VISA 金融卡持卡人參加'),
  '7010': new CatcherError('invalid', '沒有符合活動資格的卡片'),
  '7011': new CatcherError('invalid', '沒有符合活動資格的消費'),
  '7012': new CatcherError('invalid', '這個活動限正卡持卡人登錄'),
};

export function readOutcome({ err, msg = '' }: Reply): Outcome {
  if (!err) return 'registered';
  if (Object.hasOwn(outcomes, msg)) return outcomes[msg];
  throw Object.hasOwn(errors, msg) ? errors[msg] : new CatcherError('invalid', '兆豐銀行沒有接受這次登錄');
}
