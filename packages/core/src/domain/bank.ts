import type { PlanPreset } from './plan';

export interface BankInfo {
  id: string;
  code: string;
  name: string;
  registrationUrl: string;
  presets?: PlanPreset[];
}

export interface Bank extends BankInfo {
  assisted: boolean;
  codePerCampaign: boolean;
}

export interface Challenge {
  image: string;
  length: number;
  expiresAt: string;
}

export interface Campaign {
  id: string;
  name: string;
  registered: boolean;
  exclusiveGroup?: string;
  opensAt?: string;
  upcoming?: boolean;
}

export type Outcome = 'registered' | 'full' | 'unconfirmed';

export interface Submission extends Campaign {
  outcome: Outcome;
}
