import type { Plan, RegistrationRecord } from '../domain/plan';

export interface PlanRepository {
  list(userId: string): Promise<Plan[]>;
  save(userId: string, plan: Plan, remindAt: Date | null): Promise<void>;
  remove(userId: string, planId: string): Promise<void>;
  listDue(now: Date): Promise<{ userId: string; plan: Plan }[]>;
}

export interface RecordRepository {
  list(userId: string): Promise<RegistrationRecord[]>;
  add(userId: string, records: RegistrationRecord[]): Promise<void>;
}

export interface DeviceRepository {
  list(userId: string): Promise<string[]>;
  save(userId: string, endpoint: string): Promise<void>;
  remove(endpoint: string): Promise<void>;
}

export interface Repositories {
  plans: PlanRepository;
  records: RecordRepository;
  devices: DeviceRepository;
}
