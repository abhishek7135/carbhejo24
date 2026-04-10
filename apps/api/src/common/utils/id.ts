// @ts-nocheck
import { CounterModel } from '../../db/models.js';

export const nextSequence = async (key: string) => {
  const counter = await CounterModel.findOneAndUpdate(
    { key },
    { $inc: { value: 1 } },
    { new: true, upsert: true },
  );
  return counter.value;
};

export const createPublicId = async (prefix: string) => {
  const value = await nextSequence(prefix);
  return `${prefix}-${String(value).padStart(5, '0')}`;
};

