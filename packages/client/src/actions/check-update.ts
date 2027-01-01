import { showToast, track } from '../feedback';
import { platform } from '../platform';
import { useCatcher } from '../store';

export const checkUpdate = () =>
  track('check-update', async () => {
    const version = await platform().updates?.find();
    if (version) useCatcher.setState({ update: { version, isOpen: true, progress: null } });
    else showToast('success', '已經是最新版本');
  });
