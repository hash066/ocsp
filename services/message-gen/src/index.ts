import Fastify from "fastify";
import * as dotenv from "dotenv";
import { draftRoutes } from "./routes/draft.routes.js";
import { startGenerateWorker } from "./workers/generate.worker.js";

dotenv.config();

const fastify = Fastify({ logger: true });

const port = Number(process.env.PORT ?? 3011);

fastify.get('/health', async () => ({ status: 'ok', service: 'message-gen', port, timestamp: new Date().toISOString() }));
fastify.register(draftRoutes, { prefix: "/v1" });

startGenerateWorker();

const start = async () => {
  try {
    await fastify.listen({ port, host: "0.0.0.0" });
    fastify.log.info(`Message-gen listening on ${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
