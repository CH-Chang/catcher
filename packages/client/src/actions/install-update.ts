import { track } from '../feedback';
import { platform } from '../platform';
import { useCatcher } from '../store';

const showProgress = (progress: number | null) =>
  useCatcher.setState(({ update }) => ({ update: update && { ...update, progress } }));

export const installUpdate = () =>
  track('install-update', async () => {
    try {
      await platform().updates?.install(showProgress);
    } finally {
      showProgress(null);
    }
  });
