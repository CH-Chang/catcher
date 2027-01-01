import type { BankConnectors, BankInfo } from '@catcher/core';
import { cathay } from './cathay/info';
import { createChbConnector } from './chb/connector';
import { chb } from './chb/info';
import { ctbc } from './ctbc/info';
import { createEsunConnector } from './esun/connector';
import { esun } from './esun/info';
import { createFeibConnector } from './feib/connector';
import { feib } from './feib/info';
import { createFirstConnector } from './first/connector';
import { first } from './first/info';
import { fubon } from './fubon/info';
import type { Fetch } from './http/bank-session';
import { createKgiConnector } from './kgi/connector';
import { kgi } from './kgi/info';
import { mega } from './mega/info';
import { sinopac } from './sinopac/info';
import { taishin } from './taishin/info';
import { ubot } from './ubot/info';

export const banks: readonly BankInfo[] = [cathay, ctbc, esun, taishin, fubon, sinopac, feib, first, mega, ubot, chb, kgi];

export const createConnectors = (fetch: Fetch): BankConnectors => ({
  chb: createChbConnector(fetch),
  esun: createEsunConnector(fetch),
  feib: createFeibConnector(fetch),
  first: createFirstConnector(fetch),
  kgi: createKgiConnector(fetch),
});
