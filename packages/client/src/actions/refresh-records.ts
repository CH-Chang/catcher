import { platform } from '../platform';
import { useCatcher } from '../store';

export async function refreshRecords() {
  if (useCatcher.getState().status !== 'signed-in') return;
  const records = await platform().gateway.records.list().catch(() => null);
  if (records) useCatcher.setState({ records });
}
