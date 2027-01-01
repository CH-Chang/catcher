import type { Campaign, Challenge, Outcome } from '../domain/bank';
import type { Identity } from '../domain/identity';

export interface BankConnector {
  open(): Promise<{ state: string; challenge: Challenge | null }>;
  verify(state: string, identity: Identity, code: string): Promise<{ state: string; campaigns: Campaign[] }>;
  listCampaigns(state: string): Promise<{ state: string; campaigns: Campaign[] }>;
  challenge?(state: string, campaignId: string): Promise<{ state: string; challenge: Challenge | null }>;
  submit(state: string, campaignIds: string[], code?: string): Promise<{ state: string; outcome: Outcome }>;
}

export type BankConnectors = Readonly<Record<string, BankConnector>>;
