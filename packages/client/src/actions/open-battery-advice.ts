import { useCatcher } from '../store';

export const openBatteryAdvice = () =>
  useCatcher.setState(({ battery }) => ({ battery: battery && { ...battery, isOpen: true } }));
