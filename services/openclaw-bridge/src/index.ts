import Fastify from 'fastify';
import { OpenClawClient } from './lib/openclaw.client';
import './heartbeat.worker'; // Initialize cron jobs

async function main() {
  const app = Fastify({ logger: true });
  const client = new OpenClawClient();

  // Health endpoint for OpenClaw Skill verification
  app.get('/health', async () => {
    const gatewayHealthy = await client.checkHealth();
    return {
      status: 'ok',
      service: 'openclaw-bridge',
      gateway_connected: gatewayHealthy,
      timestamp: new Date().toISOString()
    };
  });

  // Manual trigger for demo purposes
  app.post('/api/v1/openclaw/trigger-heartbeat', async () => {
    await client.notify('Manual Heartbeat Trigger: Scanning for networking opportunities...');
    return { success: true };
  });

  const port = Number(process.env.PORT || 3090);
  await app.listen({ port, host: '0.0.0.0' });
  app.log.info(`OpenClaw Bridge listening on ${port}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
