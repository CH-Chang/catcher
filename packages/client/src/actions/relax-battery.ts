import { showToast, track } from '../feedback';
import { platform } from '../platform';
import { showBattery } from './check-battery';

export const relaxBattery = () =>
  track('relax-battery', async () => {
    const state = await platform().battery?.relax();
    if (!state) return;
    showBattery(state, state.isLimited || state.needsAutoStart);
    if (!state.isLimited) showToast('success', '已解除電池限制');
  });
