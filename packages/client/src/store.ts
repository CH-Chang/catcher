import type { Bank, Campaign, Challenge, Identity, Outcome, Plan, RegistrationRecord } from '@catcher/core';
import { create } from 'zustand';
import type { ReminderState, SignInMethod, User } from './platform';

export type RunPhase =
  | 'identity'
  | 'connecting'
  | 'code'
  | 'verifying'
  | 'waiting'
  | 'listing'
  | 'choosing'
  | 'submitting'
  | 'done'
  | 'failed';

export interface Run {
  plan: Plan;
  phase: RunPhase;
  attempt: number;
  message: string;
  session: string;
  challenge: Challenge | null;
  opensAt: Date | null;
  clockOffset: number;
  campaigns: Campaign[];
  submitted: Campaign[];
  outcome: Outcome | null;
}

export interface Toast {
  id: number;
  tone: 'success' | 'error';
  message: string;
}

export interface CatcherState {
  status: 'loading' | 'signed-out' | 'signed-in' | 'failed';
  method: SignInMethod | null;
  user: User | null;
  banks: Bank[];
  plans: Plan[];
  records: RegistrationRecord[];
  identity: Identity | null;
  reminders: ReminderState;
  run: Run | null;
  pending: ReadonlySet<string>;
  toast: Toast | null;
}

export const signedOutState = {
  user: null,
  banks: [],
  plans: [],
  records: [],
  identity: null,
  run: null,
} satisfies Partial<CatcherState>;

export const useCatcher = create<CatcherState>()(() => ({
  ...signedOutState,
  status: 'loading',
  method: null,
  reminders: 'off',
  pending: new Set<string>(),
  toast: null,
}));

export const usePending = (key: string) => useCatcher(({ pending }) => pending.has(key));
