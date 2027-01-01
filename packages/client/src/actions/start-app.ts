import { loadAccount } from '../load-account';
import { platform } from '../platform';
import { useCatcher } from '../store';

export async function startApp() {
  useCatcher.setState({ status: 'loading' });
  try {
    const { user, method } = await platform().auth.restore();
    useCatcher.setState({ method });
    if (user) await loadAccount(user);
    else useCatcher.setState({ status: 'signed-out' });
  } catch {
    useCatcher.setState({ status: 'failed' });
  }
}
