import { Queue, Worker, QueueEvents } from 'bullmq';
import IORedis from 'ioredis';

// Reuse existing Redis connection for all queues
export const redisConnection = new IORedis({
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  maxRetriesPerRequest: null,
});

// Outbound queue for completed plans
export const planCreatedQueue = new Queue('plan.created', {
  connection: redisConnection,
});

export const emitPlanCreated = async (payload: any) => {
  await planCreatedQueue.add('plan_created_event', payload, {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
  });
};
