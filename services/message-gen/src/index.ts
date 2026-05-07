import Fastify from 'fastify';
import { draftRoutes } from './routes/draft.routes';
import { startGenerateWorker } from './workers/generate.worker';
import * as dotenv from 'dotenv';

dotenv.config();

const fastify = Fastify({ logger: true });

fastify.register(draftRoutes, { prefix: '/v1' });

startGenerateWorker();

const start = async () => {
  try {
    await fastify.listen({ port: 3000, host: '0.0.0.0' });
    fastify.log.info('Message-gen service listening on port 3000');
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
