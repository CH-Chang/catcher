import { showToast, track } from '../feedback';
import { platform } from '../platform';
import { useCatcher } from '../store';

export const clearIdentity = () =>
  track('clear-identity', async () => {
    await platform().vault.clear();
    useCatcher.setState({ identity: null });
    showToast('success', '登錄資料已清除');
  });
