import { track } from '../feedback';
import { loadAccount } from '../load-account';
import { platform } from '../platform';

export const signIn = (credential = '') =>
  track('sign-in', async () => loadAccount(await platform().auth.signIn(credential)));
