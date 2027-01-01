import { configurePlatform, runScheduledPlan } from '@catcher/client';
import { followBackground, tellHost } from './platform/native/background-host';
import { createBackgroundPlatform } from './platform/native/background-platform';

configurePlatform(createBackgroundPlatform());

followBackground(async (planId, opensAt, signal) => {
  await runScheduledPlan({ planId, opensAt }, signal).catch(() => undefined);
  tellHost('finish', { planId });
});
