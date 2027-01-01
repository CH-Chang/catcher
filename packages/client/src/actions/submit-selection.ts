import type { Campaign } from '@catcher/core';
import { guardRun, submitCampaigns } from '../run-flow';

export const submitSelection = (campaigns: Campaign[]) => guardRun((signal) => submitCampaigns(signal, campaigns));
