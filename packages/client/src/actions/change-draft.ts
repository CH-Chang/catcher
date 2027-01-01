import type { PlanInput } from '@catcher/core';
import { useCatcher } from '../store';

export const changeDraft = (patch: Partial<PlanInput>) =>
  useCatcher.setState(({ draft }) => (draft ? { draft: { ...draft, ...patch } } : {}));
