import { CatcherError } from '../domain/errors';
import { isBirthday, isIdNumber } from '../domain/identity';
import type { Gateway } from '../gateway';
import type { Dependencies } from './dependencies';

export function createRegistration({ connectors, seal }: Dependencies, userId: string): Gateway['registration'] {
  const connectorOf = (bankId: string) => {
    if (!Object.hasOwn(connectors, bankId)) throw new CatcherError('not-found', '這家銀行需要到官方網站登錄');
    return connectors[bankId];
  };
  const contextOf = (bankId: string) => `${userId}:${bankId}`;
  const close = (bankId: string, state: string) => seal.close(state, contextOf(bankId));
  const open = (bankId: string, session: string) => seal.open(session, contextOf(bankId));

  return {
    async open(bankId) {
      const { state, challenge } = await connectorOf(bankId).open();
      return { session: await close(bankId, state), challenge };
    },
    async verify(bankId, session, identity, code) {
      if (!isIdNumber(identity.idNumber) || !isBirthday(identity.birthday)) {
        throw new CatcherError('invalid', '身分證字號或生日不正確');
      }
      const { state, campaigns } = await connectorOf(bankId).verify(await open(bankId, session), identity, code);
      return { session: await close(bankId, state), campaigns };
    },
    async listCampaigns(bankId, session) {
      const { state, campaigns } = await connectorOf(bankId).listCampaigns(await open(bankId, session));
      return { session: await close(bankId, state), campaigns };
    },
    async challenge(bankId, session, campaignId) {
      const connector = connectorOf(bankId);
      if (!connector.challenge) throw new CatcherError('not-found', '這家銀行不用逐項輸入驗證碼');
      const { state, challenge } = await connector.challenge(await open(bankId, session), campaignId);
      return { session: await close(bankId, state), challenge };
    },
    async submit(bankId, session, campaignIds, code) {
      const { state, outcome } = await connectorOf(bankId).submit(await open(bankId, session), campaignIds, code);
      return { session: await close(bankId, state), outcome };
    },
  };
}
