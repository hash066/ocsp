import { prisma } from '@repo/db';

export class AssetRetrievalService {
  async getRelevantAssets(userId: string, opportunityTechStack: string[], targetPersona: string) {
    const userProfile = await prisma.userProfile.findUnique({
      where: { userId },
      include: { assets: true }
    });

    if (!userProfile || !userProfile.assets || !userProfile.assets.length) {
      return null;
    }

    const assets = userProfile.assets;

    if (targetPersona.toLowerCase().includes('technical') || targetPersona.toLowerCase().includes('builder')) {
      const githubAssets = assets.filter((a: any) => a.type === 'github');
      if (githubAssets.length > 0) {
        const matchingAsset = githubAssets.find((a: any) => 
          opportunityTechStack.some(tech => a.techStack?.includes(tech))
        );
        return matchingAsset || githubAssets[0];
      }
    }
    
    if (targetPersona.toLowerCase().includes('hustler') || targetPersona.toLowerCase().includes('founder')) {
      const outcomeAssets = assets.filter((a: any) => a.type === 'outcome' || a.metrics != null);
      if (outcomeAssets.length > 0) {
        return outcomeAssets[0];
      }
    }

    return assets[0];
  }
}
