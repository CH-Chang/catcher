import type { BankConnectors, BankInfo } from '@catcher/core';
import { amex } from './amex/info';
import { bok } from './bok/info';
import { bot } from './bot/info';
import { cathay } from './cathay/info';
import { createChbConnector } from './chb/connector';
import { chb } from './chb/info';
import { cota } from './cota/info';
import { ctbc } from './ctbc/info';
import { dbs } from './dbs/info';
import { createEntieConnector } from './entie/connector';
import { entie } from './entie/info';
import { createEsunConnector } from './esun/connector';
import { esun } from './esun/info';
import { createFeibConnector } from './feib/connector';
import { feib } from './feib/info';
import { createFirstConnector } from './first/connector';
import { first } from './first/info';
import { fubon } from './fubon/info';
import { createHncbConnector } from './hncb/connector';
import { hncb } from './hncb/info';
import { hsbc } from './hsbc/info';
import type { Fetch } from './http/bank-session';
import { createKgiConnector } from './kgi/connector';
import { kgi } from './kgi/info';
import { createLandbankConnector } from './landbank/connector';
import { landbank } from './landbank/info';
import { createMegaConnector } from './mega/connector';
import { mega } from './mega/info';
import { rakuten } from './rakuten/info';
import { createScsbConnector } from './scsb/connector';
import { scsb } from './scsb/info';
import { sinopac } from './sinopac/info';
import { standardchartered } from './standardchartered/info';
import { sunny } from './sunny/info';
import { taishin } from './taishin/info';
import { tbb } from './tbb/info';
import { createTcbConnector } from './tcb/connector';
import { tcb } from './tcb/info';
import { tcbbank } from './tcbbank/info';
import { ubot } from './ubot/info';
import { yuanta } from './yuanta/info';

export type { BankReply } from './http/bank-session';

export const banks: readonly BankInfo[] = [
  cathay,
  ctbc,
  esun,
  taishin,
  fubon,
  sinopac,
  feib,
  first,
  hncb,
  tcb,
  mega,
  ubot,
  yuanta,
  dbs,
  hsbc,
  bot,
  tbb,
  tcbbank,
  bok,
  standardchartered,
  sunny,
  cota,
  entie,
  rakuten,
  amex,
  scsb,
  landbank,
  chb,
  kgi,
];

export const createConnectors = (fetch: Fetch): BankConnectors => ({
  chb: createChbConnector(fetch),
  entie: createEntieConnector(fetch),
  esun: createEsunConnector(fetch),
  feib: createFeibConnector(fetch),
  first: createFirstConnector(fetch),
  hncb: createHncbConnector(fetch),
  kgi: createKgiConnector(fetch),
  landbank: createLandbankConnector(fetch),
  mega: createMegaConnector(fetch),
  scsb: createScsbConnector(fetch),
  tcb: createTcbConnector(fetch),
});
