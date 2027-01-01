import type { BankInfo } from '../domain/bank';
import type { BankConnectors } from '../ports/bank-connector';
import type { Repositories } from '../ports/repositories';
import type { SessionSeal } from '../ports/session-seal';

export interface Dependencies {
  repositories: Repositories;
  banks: readonly BankInfo[];
  connectors: BankConnectors;
  seal: SessionSeal;
  createId: () => string;
  now: () => Date;
}
