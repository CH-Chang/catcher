import { platform } from '../platform';

export const tick = () => platform().tick?.();
