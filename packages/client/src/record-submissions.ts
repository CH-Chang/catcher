import type { Plan, Submission } from '@catcher/core';
import { platform } from './platform';
import { useCatcher } from './store';

export async function recordSubmissions({ id, bankId }: Plan, submissions: Submission[]) {
  if (!submissions.length) return;
  const added = await platform().gateway.records.add(
    submissions.map(({ name, outcome }) => ({ planId: id, bankId, campaignName: name, outcome })),
  );
  useCatcher.setState(({ records }) => ({ records: [...added, ...records] }));
}
