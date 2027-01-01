import type { Campaign, Challenge, Gateway, Identity, Plan, WakeUp } from '@catcher/core';

export interface User {
  id: string;
  name: string;
  email: string;
  picture: string;
}

export type SignInMethod = { type: 'google'; clientId: string } | { type: 'device' };

export type ReminderState = 'unsupported' | 'blocked' | 'off' | 'on';

export type Connection = 'server' | 'device';

export interface CodeRequest {
  plan: Plan;
  challenge: Challenge;
  campaign?: Campaign;
  signal?: AbortSignal;
}

export interface Scheduler {
  sync(wakeUps: WakeUp[]): Promise<void>;
  sleep(milliseconds: number, signal?: AbortSignal): Promise<void>;
  askCode(request: CodeRequest): Promise<string | null>;
}

export interface AppUpdates {
  read(): Promise<string>;
  find(): Promise<string | null>;
  install(onProgress: (percent: number) => void): Promise<void>;
}

export interface BatteryState {
  isLimited: boolean;
  needsAutoStart: boolean;
}

export interface Battery {
  read(): Promise<BatteryState>;
  relax(): Promise<BatteryState>;
  openSettings(): Promise<BatteryState>;
  hasSeenAdvice(): boolean;
  rememberAdvice(): void;
}

export interface Platform {
  gateway: Gateway;
  auth: {
    restore(): Promise<{ user: User | null; method: SignInMethod | null }>;
    signIn(credential: string): Promise<User>;
    signOut(): Promise<void>;
  };
  vault: {
    read(): Promise<Identity | null>;
    save(identity: Identity): Promise<void>;
    clear(): Promise<void>;
  };
  reminders: {
    read(): Promise<ReminderState>;
    enable(): Promise<ReminderState>;
    disable(): Promise<ReminderState>;
    show(title: string, body: string, planId?: string): void;
  };
  connections?: {
    unavailable: Partial<Record<Connection, string>>;
    read(): Connection | null;
    choose(connection: Connection): void;
  };
  scheduler?: Scheduler;
  updates?: AppUpdates;
  tick?(): void;
  leave?(): void;
  battery?: Battery;
  prepareCodeReader?(): Promise<void>;
  readCode?(image: string): Promise<string>;
}

let current: Platform | undefined;

export const configurePlatform = (platform: Platform) => {
  current = platform;
};

export const platform = () => {
  if (!current) throw new Error('configurePlatform must be called first');
  return current;
};
