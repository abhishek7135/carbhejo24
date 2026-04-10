export const queueService = {
  async enqueue<T>(jobName: string, payload: T, processor: (payload: T) => Promise<void>) {
    await processor(payload);
    return { jobName, payload };
  },
};
