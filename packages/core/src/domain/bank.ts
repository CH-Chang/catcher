export interface BankInfo {
  id: string;
  code: string;
  name: string;
  registrationUrl: string;
}

export interface Bank extends BankInfo {
  assisted: boolean;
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
}

export type Outcome = 'registered' | 'full' | 'unconfirmed';
