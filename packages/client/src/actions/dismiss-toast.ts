import { useCatcher } from '../store';

export const dismissToast = (id: number) =>
  useCatcher.setState(({ toast }) => (toast?.id === id ? { toast: null } : {}));
