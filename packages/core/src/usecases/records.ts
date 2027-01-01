import type { Gateway } from '../gateway';
import type { Dependencies } from './dependencies';

export const createRecords = ({ repositories, createId, now }: Dependencies, userId: string): Gateway['records'] => ({
  list: () => repositories.records.list(userId),
  async add(inputs) {
    const createdAt = now().toISOString();
    const records = inputs.map((input) => ({ ...input, id: createId(), createdAt }));
    await repositories.records.add(userId, records);
    return records;
  },
});
