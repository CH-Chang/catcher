import { loadAccount } from '../load-account';
import { platform } from '../platform';
import { useCatcher } from '../store';
import { offerUpdate } from './offer-update';
import { offerBatteryAdvice } from './offer-battery-advice';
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
  const { auth, connections, scheduler, updates } = platform();
  useCatcher.setState({
    status: 'loading',
    connection: connections ? connections.read() : 'device',
    unavailable: connections?.unavailable ?? null,
    runsInBackground: scheduler !== undefined,
  });
  try {
    const [{ user, method }, version] = await Promise.all([auth.restore(), updates?.read() ?? null]);
    useCatcher.setState({ method, version });
    void offerUpdate();
    if (user) {
      await loadAccount(user);
      void offerBatteryAdvice();
    } else useCatcher.setState({ status: 'signed-out' });
  } catch {
    useCatcher.setState({ status: 'failed' });
  }
}
