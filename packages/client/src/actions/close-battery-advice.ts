import { platform } from '../platform';
import { useCatcher } from '../store';

export function closeBatteryAdvice() {
  platform().battery?.rememberAdvice();
  useCatcher.setState(({ battery }) => ({ battery: battery && { ...battery, isOpen: false } }));
}
