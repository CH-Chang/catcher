import { platform } from '../platform';
import { useCatcher } from '../store';

export function leaveApp() {
  useCatcher.setState({ isLeaving: false });
  platform().leave?.();
}
