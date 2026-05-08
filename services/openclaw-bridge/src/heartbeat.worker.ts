import cron from 'node-cron';
import { prisma } from '@oscp/db';
import { OpenClawClient } from './lib/openclaw.client';

const client = new OpenClawClient();

/**
 * HEARTBEAT LOGIC (Referencing .openclaw/HEARTBEAT.md)
 * This runs for REAL in the background.
 */

// 1. Every morning at 9:00 AM (Check for responses and new opportunities)
cron.schedule('0 9 * * *', async () => {
  console.log('[Heartbeat] Running 9 AM Proactive Check...');
  
  // A. Check for new opportunities
  const newOpps = await prisma.opportunity.findMany({
    where: {
      createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      matchScore: { gte: 0.7 }
    }
  });

  if (newOpps.length > 0) {
    await client.notify(
      `🦞 Good morning! I found ${newOpps.length} high-match opportunities since yesterday. Want to run a recon scan on them?`
    );
  }

  // B. Check for message responses (simulated for demo, but queryable)
  const pendingFollowups = await prisma.outreachAttempt.count({
    where: { status: 'sent', updatedAt: { lte: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) } }
  });

  if (pendingFollowups > 0) {
    await client.notify(
      `📅 You have ${pendingFollowups} contacts that haven't responded in 3 days. Should I pivot to a "Soft Value Follow-up" strategy?`
    );
  }
});

// 2. Memory Sync (Run every hour to ensure OpenClaw "knows" what YouGet knows)
cron.schedule('0 * * * *', async () => {
  console.log('[Heartbeat] Syncing Identity Graph to OpenClaw Memory...');
  
  const connections = await prisma.person.count();
  const opportunities = await prisma.opportunity.count();
  
  await client.syncMemory('youget_state', {
    totalConnections: connections,
    totalOpportunities: opportunities,
    lastSync: new Date().toISOString()
  });
});

console.log('🦞 OpenClaw Proactive Heartbeat Daemon is active.');
