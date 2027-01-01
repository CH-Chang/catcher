import { loadAccount } from '../load-account';
import { platform } from '../platform';
import { useCatcher } from '../store';
import { syncSchedule } from './sync-schedule';

let stopFollowing = () => {};

function followPlans() {
  stopFollowing();
  stopFollowing = useCatcher.subscribe(({ plans }, previous) => {
    if (plans !== previous.plans) void syncSchedule(plans);
  });
}

export async function startApp() {
  followPlans();
  const { connections, scheduler } = platform();
  useCatcher.setState({
    status: 'loading',
    connection: connections ? connections.read() : 'device',
    unavailable: connections?.unavailable ?? null,
    runsInBackground: scheduler !== undefined,
  });
  try {
    const { user, method } = await platform().auth.restore();
    useCatcher.setState({ method });
    if (user) await loadAccount(user);
    else useCatcher.setState({ status: 'signed-out' });
  } catch {
    useCatcher.setState({ status: 'failed' });
  }
}
