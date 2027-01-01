import type { Gateway, Identity } from '@catcher/core';

export interface User {
  id: string;
  name: string;
  email: string;
  picture: string;
}

export type SignInMethod = { type: 'google'; clientId: string } | { type: 'device' };

export type ReminderState = 'unsupported' | 'blocked' | 'off' | 'on';

export interface Platform {
  gateway: Gateway;
  auth: {
    restore(): Promise<{ user: User | null; method: SignInMethod }>;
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
    show(title: string, body: string): void;
  };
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
