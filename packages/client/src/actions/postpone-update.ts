import { useCatcher } from '../store';

export function postponeUpdate() {
  useCatcher.setState(({ update, pending }) => ({
    update: update && { ...update, isOpen: pending.has('install-update') },
  }));
}
