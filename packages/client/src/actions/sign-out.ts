import { track } from '../feedback';
import { platform } from '../platform';
import { closeRun } from '../run-flow';
import { signedOutState, useCatcher } from '../store';

export const signOut = () =>
  track('sign-out', async () => {
    const { auth, reminders, vault } = platform();
    closeRun();
    if (useCatcher.getState().reminders === 'on') await reminders.disable();
    await auth.signOut();
    await vault.clear();
    useCatcher.setState({ ...signedOutState, status: 'signed-out', reminders: 'off' });
  });
