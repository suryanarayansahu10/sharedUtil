import { Queue, Worker } from "bullmq";
import { redis } from "./redisClient.js";

const queues = new Map();

const getQueue = (topic) => {
  if (!queues.has(topic)) {
    queues.set(topic, new Queue(topic, { connection: redis }));
  }
  return queues.get(topic);
};

export const publishEvent = async (topic, payload, options = {}) => {
  const queue = getQueue(topic);
  await queue.add(
    topic,
    {
      ...payload,
      _correlationId:
        options.correlationId || payload._correlationId || "sys-event",
    },
    {
      attempts: options.retries || 3,
      backoff: { type: "exponential", delay: 5000 },
      delay: options.delayMs || 0,
      removeOnComplete: { age: 3600, count: 1000 },
      removeOnFail: { age: 86400 * 7 },
    },
  );
};

export const subscribeEvent = (topic, handler) => {
  return new Worker(
    topic,
    async (job) => {
      await handler(job.data, job.data._correlationId);
    },
    { connection: redis, concurrency: 5 },
  );
};
