import type { Bank, Campaign, Challenge, Outcome } from './domain/bank';
import type { Identity } from './domain/identity';
import type { Plan, PlanInput, RecordInput, RegistrationRecord } from './domain/plan';

export interface Gateway {
  clock: {
    read(): Promise<number>;
  };
  banks: {
    list(): Promise<Bank[]>;
  };
  plans: {
    list(): Promise<Plan[]>;
    listUpcoming(): Promise<Plan[]>;
    save(input: PlanInput): Promise<Plan>;
    remove(planId: string): Promise<void>;
  };
  records: {
    list(): Promise<RegistrationRecord[]>;
    add(inputs: RecordInput[]): Promise<RegistrationRecord[]>;
  };
  devices: {
    save(endpoint: string): Promise<void>;
    remove(endpoint: string): Promise<void>;
  };
  registration: {
    open(bankId: string): Promise<{ session: string; challenge: Challenge | null }>;
    verify(bankId: string, session: string, identity: Identity, code: string): Promise<{ session: string; campaigns: Campaign[] }>;
    listCampaigns(bankId: string, session: string): Promise<{ session: string; campaigns: Campaign[] }>;
    challenge(bankId: string, session: string, campaignId: string): Promise<{ session: string; challenge: Challenge | null }>;
    submit(bankId: string, session: string, campaignIds: string[], code: string): Promise<{ session: string; outcome: Outcome }>;
  };
}

export type GatewayGroup = keyof Gateway;
