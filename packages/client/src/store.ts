import type { Bank, Campaign, Challenge, Identity, Outcome, Plan, PlanInput, RegistrationRecord, Submission } from '@catcher/core';
import { create } from 'zustand';
import type { BatteryState, Connection, ReminderState, SignInMethod, User } from './platform';

export type RunPhase =
  | 'identity'
  | 'connecting'
  | 'code'
  | 'verifying'
  | 'browsing'
  | 'waiting'
  | 'listing'
  | 'choosing'
  | 'submitting'
  | 'done'
  | 'failed';

export type RunPurpose = 'register' | 'browse';

export interface Run {
  plan: Plan;
  purpose: RunPurpose;
  isInline: boolean;
  phase: RunPhase;
  attempt: number;
  message: string;
  session: string;
  challenge: Challenge | null;
  suggestedCode: string;
  codeMisses: number;
  opensAt: Date | null;
  campaigns: Campaign[];
  queued: ReadonlySet<string>;
  awaiting: Campaign[];
  submitted: Submission[];
  outcome: Outcome | null;
}

export interface Toast {
  id: number;
  tone: 'success' | 'error';
  message: string;
}

export interface Update {
  version: string;
  isOpen: boolean;
  progress: number | null;
}

export interface Clock {
  offset: number;
  accuracy: number | null;
}

export interface CatcherState {
  status: 'loading' | 'signed-out' | 'signed-in' | 'failed';
  method: SignInMethod | null;
  connection: Connection | null;
  unavailable: Partial<Record<Connection, string>> | null;
  user: User | null;
  banks: Bank[];
  plans: Plan[];
  records: RegistrationRecord[];
  identity: Identity | null;
  catalogs: Record<string, Campaign[]>;
  draft: PlanInput | null;
  reminders: ReminderState;
  runsInBackground: boolean;
  battery: (BatteryState & { isOpen: boolean }) | null;
  run: Run | null;
  pending: ReadonlySet<string>;
  toast: Toast | null;
  clock: Clock;
  version: string | null;
  isLeaving: boolean;
  update: Update | null;
}

export const signedOutState = {
  user: null,
  banks: [],
  plans: [],
  records: [],
  identity: null,
  catalogs: {},
  draft: null,
  run: null,
} satisfies Partial<CatcherState>;

export const useCatcher = create<CatcherState>()(() => ({
  ...signedOutState,
  status: 'loading',
  method: null,
  connection: null,
  unavailable: null,
  reminders: 'off',
  runsInBackground: false,
  battery: null,
  pending: new Set<string>(),
  toast: null,
  clock: { offset: 0, accuracy: null },
  version: null,
  isLeaving: false,
  update: null,
}));

export const usePending = (key: string) => useCatcher(({ pending }) => pending.has(key));
