import { platform, type BatteryState } from '../platform';
import { useCatcher } from '../store';

export const showBattery = (state: BatteryState, isOpen: boolean) => useCatcher.setState({ battery: { ...state, isOpen } });

export async function checkBattery() {
  const state = await platform().battery?.read().catch(() => null);
  if (!state) return;
  const isOpen = useCatcher.getState().battery?.isOpen ?? false;
  showBattery(state, isOpen && (state.isLimited || state.needsAutoStart));
}
