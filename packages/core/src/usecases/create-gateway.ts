import type { Gateway } from '../gateway';
import type { Dependencies } from './dependencies';
import { createPlans } from './plans';
import { createRecords } from './records';
import { createRegistration } from './registration';

export function createGateway(dependencies: Dependencies, userId: string): Gateway {
  const { banks, connectors, now, repositories } = dependencies;
  return {
    clock: {
      read: async () => now().getTime(),
    },
    banks: {
      list: async () =>
        banks
          .map((bank) => ({
            ...bank,
            assisted: Object.hasOwn(connectors, bank.id),
            codePerCampaign: Boolean(connectors[bank.id]?.challenge),
          }))
          .sort((a, b) => Number(b.assisted) - Number(a.assisted)),
    },
    plans: createPlans(dependencies, userId),
    records: createRecords(dependencies, userId),
    devices: {
      save: (endpoint) => repositories.devices.save(userId, endpoint),
      remove: (endpoint) => repositories.devices.remove(endpoint),
    },
    registration: createRegistration(dependencies, userId),
  };
}
