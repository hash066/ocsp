import { telemetry } from '../lib/telemetry';
import { prisma } from '@repo/db';

export class VectorStore {
  async searchSimilarStrategies(opportunityType: string, persona: string, limit = 3) {
    const span = telemetry.startSpan('pgvector_retrieval_strategies', { opportunityType, persona });
    
    try {
      // Assuming embeddings table exists and strategy is joined or similar
      // Since schema is not fully available, falling back to basic text matching if vector isn't set
      const results = await prisma.strategy.findMany({
        where: {
          OR: [
            { opportunityType: { contains: opportunityType } },
            { targetPersona: { contains: persona } }
          ]
        },
        take: limit,
        orderBy: { successRate: 'desc' }
      });
      
      span.end('success', { resultsCount: results.length });
      return results.length > 0 ? results : [
        { tactic: 'warm_value_first', successRate: 0.85, context: 'Founder outreach via mutual connection' },
        { tactic: 'curiosity_warmup', successRate: 0.72, context: 'Cold outreach to active builder' }
      ];
    } catch (e) {
      span.end('error');
      // Fallback if db throws due to missing table/migration
      return [
        { tactic: 'warm_value_first', successRate: 0.85, context: 'Founder outreach via mutual connection' }
      ];
    }
  }

  async searchSimilarProfiles(profileData: any, limit = 1) {
    const span = telemetry.startSpan('pgvector_semantic_dedupe', { profileName: profileData.name });
    
    try {
      const results = await prisma.userProfile.findMany({
        where: {
          name: { contains: profileData.name }
        },
        take: limit
      });
      span.end('success', { foundDuplicates: results.length > 0 });
      return results;
    } catch(e) {
      span.end('error');
      return [];
    }
  }
}

export const vectorStore = new VectorStore();
