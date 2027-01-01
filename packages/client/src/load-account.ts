import { platform, type User } from './platform';
import { useCatcher } from './store';

export async function loadAccount(user: User) {
  const { gateway, vault, reminders } = platform();
  const [banks, plans, records, identity, reminderState] = await Promise.all([
    gateway.banks.list(),
    gateway.plans.list(),
    gateway.records.list(),
    vault.read(),
    reminders.read(),
  ]);
  useCatcher.setState({ status: 'signed-in', user, banks, plans, records, identity, reminders: reminderState });
}
