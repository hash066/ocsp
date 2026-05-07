import { FastifyInstance } from 'fastify';
import { Queue } from 'bullmq';
import { QUEUES } from '@repo/queue/src/queues';
import { DraftApprovedPayload } from '@repo/queue/src/jobs/message.jobs';
import { prisma } from '@repo/db';

export async function draftRoutes(fastify: FastifyInstance, options: any) {
  const dispatchQueue = new Queue<DraftApprovedPayload>(QUEUES.DRAFT_APPROVED, { 
    connection: { 
      host: process.env.REDIS_HOST || 'localhost', 
      port: Number(process.env.REDIS_PORT) || 6379 
    } 
  });

  fastify.get<{ Params: { planId: string } }>('/drafts/:planId', async (request, reply) => {
    const { planId } = request.params;
    
    const drafts = await prisma.draft.findMany({
      where: { planId },
      include: { variants: true },
      orderBy: { createdAt: 'desc' }
    });

    return { planId, drafts };
  });

  fastify.post<{ Body: DraftApprovedPayload }>('/approve', async (request, reply) => {
    const { draftId, channel, recipientId } = request.body;
    
    await prisma.draft.update({
      where: { id: draftId },
      data: { status: 'approved' }
    });

    await dispatchQueue.add('dispatch', { draftId, channel, recipientId });
    
    return { success: true, message: 'Draft approved and dispatched' };
  });
}
